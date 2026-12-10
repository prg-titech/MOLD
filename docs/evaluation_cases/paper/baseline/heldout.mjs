import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseJsonSynthesisSpec, prepareJsonSynthesisJob } from "../../../../external/escher-ts/dist/components/user-friendly-json.js";
import { recursiveImpl } from "../../../../external/escher-ts/dist/components/component.js";
import { equalTermValue } from "../../../../external/escher-ts/dist/types/value.js";
import { executeTerm } from "../../../../external/escher-ts/dist/types/term.js";
import { withoutHeapEquality, reachableCountCompare, scalarArgsCompare } from "./adapter.mjs";
import { classSource, heldOutCases } from "./programs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const tasks = JSON.parse(fs.readFileSync(path.join(here, "tasks_strict_wr.json"), "utf8"));

const heapOrder = (receiver, args, roots, orderMode) => {
  const order = [];
  const seen = new Set();
  const visit = (n) => {
    const q = [n];
    while (q.length > 0) {
      const cur = q.shift();
      if (cur === null || cur === undefined || typeof cur !== "object" || seen.has(cur)) continue;
      seen.add(cur);
      order.push(cur);
      q.push(cur.next, cur.prev);
    }
  };
  visit(receiver);
  if (orderMode === "roots-first") {
    for (const k of Object.keys(roots)) visit(roots[k]);
    for (const a of args) visit(a);
  } else {
    for (const a of args) visit(a);
    for (const k of Object.keys(roots)) visit(roots[k]);
  }
  return order;
};

const encodeState = (nodes, receiver, args) => {
  const enc = (n) => ({ ref: n === null || n === undefined ? -1 : nodes.indexOf(n) });
  const valHeap = nodes.map((n) => n.val);
  const nextHeap = nodes.map((n) => enc(n.next));
  const prevHeap = nodes.map((n) => enc(n.prev));
  const nodeHeap = nodes.map((_, i) => ({
    object: { className: "DLNode", fields: { val: { ref: i }, next: nextHeap[i], prev: prevHeap[i] } },
  }));
  return [
    enc(receiver),
    nodeHeap,
    valHeap,
    nextHeap,
    prevHeap,
    ...args.map((a) => (a !== null && typeof a === "object" ? enc(a) : a)),
  ];
};

const evalWholeTerm = (raw, probRow, input, expected) => {
  const { evaluationMethod: _m, ...spec } = raw;
  const job = withoutHeapEquality(
    prepareJsonSynthesisJob(parseJsonSynthesisSpec(JSON.stringify({ ...spec, examples: [[input, expected]] }))),
  );
  const [args, want] = job.examples[0];
  try {
    let actual;
    if (probRow.recursive) {
      const meta = raw.refsynMeta;
      const compare =
        probRow.measure === "scalar-args"
          ? scalarArgsCompare(
              meta.explicitArgs.map((a) => job.inputNames.indexOf(a.name)),
              job.recursiveInvariantArgIndices,
            )
          : reachableCountCompare(
              job.inputNames.indexOf(meta.thisRefName),
              job.inputNames.indexOf(meta.classHeapName),
              job.recursiveInvariantArgIndices,
              probRow.measure ?? ["next"],
            );
      const signature = { name: job.functionName, argNames: job.inputNames, inputTypes: job.inputTypes, returnType: job.returnType };
      actual = recursiveImpl(signature, job.env, compare, probRow.bodyAst, {
        enforceDecreasingMeasure: true,
        invariantArgIndices: job.recursiveInvariantArgIndices,
      }).executeEfficient(args);
    } else {
      actual = executeTerm((n) => args[job.inputNames.indexOf(n)], job.env, probRow.bodyAst);
    }
    return equalTermValue(actual, want);
  } catch (_e) {
    return false;
  }
};

const evalWholeRow = (row) => {
  const method = row.method;
  const RefDLNode = new Function(`${classSource(method)}\nreturn DLNode;`)();
  const hcases = heldOutCases(method);
  const out = {};
  for (const orderMode of ["default", "roots-first"]) {
    let agree = 0;
    const failures = [];
    for (const hc of hcases) {
      const before = hc.build({ DLNode: RefDLNode });
      const nodes = heapOrder(before.receiver, before.args, before.roots, orderMode);
      const input = encodeState(nodes, before.receiver, before.args);
      const returned = before.receiver[method](...before.args);
      const after = [...nodes];
      for (const n of heapOrder(returned ?? null, [], { r: before.receiver, ...before.roots }, orderMode)) {
        if (!after.includes(n)) after.push(n);
      }
      const enc = (n) => ({ ref: n === null || n === undefined ? -1 : after.indexOf(n) });
      const pairOut = {
        pair: [
          after.map((n) => n.val),
          { pair: [after.map((n) => enc(n.next)), after.map((n) => enc(n.prev))] },
        ],
      };
      const retOut = returned === undefined || returned === null ? null : enc(returned);

      let ok = true;
      for (const p of row.rows) {
        const raw = tasks.find((t) => t.name === p.problem);
        const want = p.problemKind === "returnRef" ? retOut : pairOut;
        if (!evalWholeTerm(raw, p, input, want)) {
          ok = false;
          break;
        }
      }
      if (ok) agree += 1;
      else if (failures.length < 5) failures.push(hc.name);
    }
    out[orderMode] = { agree, total: hcases.length, failures };
  }
  return out;
};

const rows = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map((line) => JSON.parse(line));
for (const row of rows.filter((r) => r.success)) {
  for (const [order, result] of Object.entries(evalWholeRow(row))) {
    if (!result.total || result.agree !== result.total) {
      throw new Error(`${row.method} (${order}): ${result.agree}/${result.total}`);
    }
  }
}
