import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";
import { classSource, heldOutCases, methods as dllMethods } from "../baseline/programs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");

const parseArgInt = (flag, fallback) => {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) {
    const n = Number.parseInt(process.argv[idx + 1], 10);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
};
const argStr = (flag) => {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : null;
};

const maxCost = parseArgInt("--maxCost", 20);
const timeoutMs = parseArgInt("--timeoutMs", 4000);
const searchSizeFactor = parseArgInt("--searchSizeFactor", 3);
const repeats = parseArgInt("--repeats", 3);
const only = argStr("--only");
const outFile = path.resolve(here, argStr("--out") ?? "results.json");

const wasm = await import(pathToFileURL(path.join(repoRoot, "web/pkg/refsyn.js")).href);
const wasmBytes = fs.readFileSync(path.join(repoRoot, "web/pkg/refsyn_bg.wasm"));
wasm.initSync({ module: wasmBytes });

const { applyRefsynTaskOutcomes, runRefsynTasks } = await import(
  pathToFileURL(path.join(repoRoot, "runtime/refsyn-escher-adapter.mjs")).href
);
const { validateWholeMethod } = await import(
  pathToFileURL(path.join(repoRoot, "runtime/whole-method-validation.mjs")).href
);

const arrDL = (h, limit = 100) => {
  const fwd = [];
  let c = h;
  let tail = null;
  let k = 0;
  while (c !== null && c !== undefined) {
    k += 1;
    if (k > limit) throw new Error("cycle in DLNode fwd");
    fwd.push(c.val);
    tail = c;
    c = c.next;
  }
  const bwd = [];
  c = tail;
  k = 0;
  while (c !== null && c !== undefined) {
    k += 1;
    if (k > limit) throw new Error("cycle in DLNode bwd");
    bwd.push(c.val);
    c = c.prev;
  }
  if (JSON.stringify(fwd.slice().reverse()) !== JSON.stringify(bwd)) {
    throw new Error(`broken DLNode links fwd=${JSON.stringify(fwd)} bwd=${JSON.stringify(bwd)}`);
  }
  return fwd;
};

const evalDllHeldout = (method, response) => {
  const RefDLNode = new Function(`${classSource(method)}\nreturn DLNode;`)();
  const synSrc = `class DLNode {\n  constructor() { this.val = 0; this.prev = null; this.next = null; }\n${response.composed_method_code}\n${(response.code || []).join("\n")}\n}`;
  const SynthDLNode = vm.runInNewContext(`${synSrc}\nDLNode;`, {}, { timeout: 500 });
  const hcases = heldOutCases(method);
  let agree = 0;
  const failures = [];
  for (const hc of hcases) {
    const rb = hc.build({ DLNode: RefDLNode });
    const rRet = rb.receiver[method](...rb.args);
    const checkHead = method !== "prepend" && method !== "popFront";
    const wantHead = checkHead ? arrDL(rb.receiver) : null;
    const wantRet = dllMethods[method].returnsRef ? arrDL(rRet) : null;

    const sb = hc.build({ DLNode: SynthDLNode });
    try {
      const box = { recv: sb.receiver, args: sb.args, method, ret: null };
      vm.runInNewContext("ret = recv[method](...args);", box, { timeout: 500 });
      let ok = true;
      if (checkHead) {
        const synHead = arrDL(sb.receiver);
        ok = ok && JSON.stringify(synHead) === JSON.stringify(wantHead);
      }
      if (method === "popFront") {
        ok = ok && sb.receiver.next === null;
      }
      if (dllMethods[method].returnsRef) {
        const synRet = arrDL(box.ret);
        ok = ok && JSON.stringify(synRet) === JSON.stringify(wantRet) && box.ret !== null && box.ret.prev === null;
      }
      if (ok) agree += 1;
      else if (failures.length < 3) failures.push(hc.name);
    } catch (e) {
      if (failures.length < 3) failures.push(`${hc.name}: ${String(e?.message ?? e)}`);
    }
  }
  return { agree, total: hcases.length, failures };
};

const EXTRA_HELPERS = `
function mkForest(Cls, field, spec) {
  const m = {};
  for (const [id, v] of spec) { const n = new Cls(); n[field] = v; n.parent = null; m[id] = n; }
  for (const [id, _v, p] of spec) { if (p !== null) m[id].parent = m[p]; }
  return m;
}
function parents(m) {
  const inv = new Map(Object.entries(m).map(([k, v]) => [v, k]));
  const out = {};
  for (const [id, n] of Object.entries(m)) out[id] = n.parent === null ? null : (inv.has(n.parent) ? inv.get(n.parent) : "?");
  return out;
}
function checkUnionFind(spec, thisId, otherId) {
  const par = Object.fromEntries(spec.map(([id, _v, p]) => [id, p]));
  const root = (x) => { while (par[x] !== null) x = par[x]; return x; };
  const exp = { ...par }; exp[root(thisId)] = root(otherId);
  const m = mkForest(UFNode, "val", spec);
  m[thisId].union(m[otherId]);
  assertEq(parents(m), exp);
}

function mkTree(spec) {
  if (!spec) return null;
  const n = new TreeNode();
  n.val = spec[0];
  n.left = mkTree(spec[1]);
  n.right = mkTree(spec[2]);
  return n;
}
function arrTree(t, limit = 100) {
  let cnt = 0;
  function ser(x) {
    if (x === null || x === undefined) return null;
    if (++cnt > limit) throw new Error("cycle in TreeNode");
    return [x.val, ser(x.left), ser(x.right)];
  }
  return ser(t);
}
function assertEq(a, b) {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error("expected " + sb + ", got " + sa);
}
`;

const EXTRA_TESTS = {
  mold_tree_rotateLeft: {
    className: "TreeNode",
    fields: ["val", "left", "right"],
    checks: [
      `const t = mkTree([10,[5,null,null],[20,[15,[12,null,null],[18,null,null]],[30,null,null]]]); const nt = t.rotateLeft(); assertEq(arrTree(nt), [20,[10,[5,null,null],[15,[12,null,null],[18,null,null]]],[30,null,null]]);`,
      `const t = mkTree([1,null,[3,[2,null,null],[4,null,null]]]); const nt = t.rotateLeft(); assertEq(arrTree(nt), [3,[1,null,[2,null,null]],[4,null,null]]);`,
      `const t = mkTree([10,null,[20,null,[30,null,null]]]); const nt = t.rotateLeft(); assertEq(arrTree(nt), [20,[10,null,null],[30,null,null]]);`,
    ],
  },
  mold_uf_union: {
    className: "UFNode",
    fields: ["val", "parent"],
    checks: [
      `checkUnionFind([["a0",101,null],["a1",202,"a0"],["a2",303,"a1"],["a3",404,"a2"],["a4",505,"a3"],["a5",606,"a0"],["b0",707,null],["b1",808,"b0"],["b2",909,"b1"]], "a4", "b2");`,
      `checkUnionFind([["a0",111,null],["a1",222,"a0"],["a2",333,"a1"],["b0",444,null],["b1",555,"b0"],["b2",666,"b1"],["b3",777,"b2"],["b4",888,"b3"],["b5",999,"b4"],["b6",123,"b2"]], "a2", "b5");`,
      `checkUnionFind([["a0",141,null],["a1",252,"a0"],["b0",363,null],["b1",474,"b0"],["c0",585,null],["c1",696,"c0"]], "a1", "b1");`,
      `checkUnionFind([["a0",131,null],["a1",241,"a0"],["a2",351,"a1"],["a3",461,"a2"],["a4",571,"a3"],["a5",681,"a4"],["b0",791,null]], "a5", "b0");`,
      `checkUnionFind([["a0",17,null],["b0",29,null]], "a0", "b0");`,
    ],
  },

};

const evalExtraHeldout = (slug, response) => {
  const spec = EXTRA_TESTS[slug];
  const initFields = spec.fields.map((f) => (f === "val" ? "this.val = 0;" : `this.${f} = null;`)).join(" ");
  const clsSrc = `class ${spec.className} {\n  constructor() { ${initFields} }\n${response.composed_method_code}\n${(response.code || []).join("\n")}\n}`;
  let agree = 0;
  const failures = [];
  for (let idx = 0; idx < spec.checks.length; idx += 1) {
    try {
      vm.runInNewContext(`${clsSrc}\n${EXTRA_HELPERS}\n(() => {\n${spec.checks[idx]}\n})();`, {}, { timeout: 500 });
      agree += 1;
    } catch (e) {
      failures.push(`case[${idx}]: ${String(e?.message ?? e)}`);
    }
  }
  return { agree, total: spec.checks.length, failures };
};


const runOne = (cfg) => {
  const request = JSON.parse(fs.readFileSync(path.join(here, "requests", `${cfg.method}_N${cfg.n}.json`), "utf8"));
  const t0 = performance.now();
  const artifacts = JSON.parse(wasm.synthesize_browser(JSON.stringify(request), JSON.stringify({ trace: false })));
  const response = JSON.parse(JSON.stringify(artifacts.response));
  const tasks = artifacts.task_json ? JSON.parse(artifacts.task_json) : [];
  response.code = Array.isArray(response.code) ? response.code : [];
  response.individual_codes = Array.isArray(response.individual_codes) ? response.individual_codes : [];
  if (tasks.length > 0) {
    const outcomes = runRefsynTasks(tasks, { quiet: true, maxCost, timeoutMs, searchSizeFactor });
    applyRefsynTaskOutcomes(response, outcomes);
  }
  const hasNth = (response.escher_results || []).some((r) => typeof r.rendered === "string" && r.rendered.includes("nthNextRef"));
  const validation = validateWholeMethod({ request, response, taskNames: tasks.map((t) => t.name) });
  const ms = Math.round(performance.now() - t0);

  let heldout = { agree: 0, total: 0, failures: ["whole-method validation failed"] };
  if (validation.status === "passed") {
    heldout = cfg.slug.startsWith("mold_dll_")
      ? evalDllHeldout(request.method_calls[0].methodName, response)
      : evalExtraHeldout(cfg.slug, response);
  }
  const passAll = validation.status === "passed" && heldout.agree === heldout.total && !hasNth;
  const rejectedAtTemplate = !artifacts.task_json && !response.composed_method_code;
  return {
    ms,
    holes: tasks.length,
    rejectedAtTemplate,
    templateMessage: response.list_environment_info ?? null,
    validation: validation.status,
    validationError: validation.error ?? null,
    hasNth,
    heldout,
    passAll,
    holeInformation: response.hole_information ?? null,
    escherResults: (response.escher_results || []).map((r) => ({ name: r.name, success: r.success, rendered: r.rendered, error: r.error })),
    composedMethodCode: response.composed_method_code ?? null,
  };
};

const manifest = JSON.parse(fs.readFileSync(path.join(here, "manifest.json"), "utf8"));
const singleDemo = process.argv.includes("--single-demo");
const configs = manifest.configs.filter((c) => (c.n === 1) === singleDemo && (!only || c.method === only));
const results = configs.map((c) => ({ ...c, runs: [] }));
const save = () => {
  for (const r of results) {
    r.passAll = r.runs.length > 0 ? r.runs[0].passAll : null;
    r.passAllEveryRun = r.runs.length > 0 ? r.runs.every((x) => x.passAll === r.runs[0].passAll) : null;
    r.msRuns = r.runs.map((x) => x.ms);
    r.medianMs = r.msRuns.length ? [...r.msRuns].sort((a, b) => a - b)[Math.floor((r.msRuns.length - 1) / 2)] : null;
  }
  fs.writeFileSync(
    outFile,
    JSON.stringify({ maxCost, timeoutMs, searchSizeFactor, repeatsForPassing: repeats, node: process.version, results }, null, 2) + "\n",
    "utf8",
  );
};

const log = (r, x, round) =>
  console.log(
    `[r${round}] ${`${r.slug}/${r.seq}_N${r.n}`.padEnd(40)} ${String(x.ms).padStart(6)}ms holes=${x.holes} tmplRej=${x.rejectedAtTemplate} val=${x.validation.padEnd(6)} nth=${x.hasNth} heldout=${x.heldout.agree}/${x.heldout.total} -> ${x.passAll ? "PASS" : "FAIL"}`,
  );

for (const r of results) {
  const x = runOne(r);
  r.runs.push(x);
  log(r, x, 1);
  if (!x.passAll) {
    if (x.rejectedAtTemplate) console.log("  template:", x.templateMessage);
    for (const e of x.escherResults) console.log(`  ${e.name}: ${e.success ? "ok" : "FAIL"} ${e.rendered ?? ""} ${e.error ?? ""}`);
    console.log("  details:", x.validationError ?? x.heldout.failures.slice(0, 2));
  }
  save();
}
for (let round = 2; round <= repeats; round += 1) {
  for (const r of results) {
    if (!r.runs[0].passAll) continue;
    const x = runOne(r);
    r.runs.push(x);
    log(r, x, round);
    save();
  }
}
save();
console.log(`done: ${results.filter((r) => r.passAll).length}/${results.length} configs passAll (first run)`);
