import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseJsonSynthesisSpec, prepareJsonSynthesisJob } from "../../../../external/escher-ts/dist/components/user-friendly-json.js";
import { showTerm } from "../../../../external/escher-ts/dist/types/term.js";
import { synthesizeWithMeasures, withoutHeapEquality } from "./adapter.mjs";
import { methods } from "./programs.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const [method, nArg] = process.argv.slice(2);
const nDemos = Number.parseInt(nArg, 10);
if (!(nDemos >= 1 && nDemos <= 3)) throw new Error("N must be 1..3");

const UNUSED_LIST_COMPS = new Set(["head", "tail", "cons", "nil", "concat"]);

const budget = { maxCost: 20, timeoutMs: 4000, searchSizeFactor: 3 };
const tasks = JSON.parse(readFileSync(path.join(here, "tasks_strict_wr.json"), "utf8"));
const subNames = methods[method].returnsRef ? [`${method}-env`, `${method}-returnRef`] : [`${method}-env`];

const rows = [];
for (const name of subNames) {
  const raw = tasks.find((t) => t.name === name);
  const { evaluationMethod: _m, ...spec } = raw;
  spec.components = spec.components.filter((c) => !UNUSED_LIST_COMPS.has(c.name));
  spec.examples = spec.examples.slice(0, nDemos);
  const statuses = [];
  let maxReachedLevel = 0;
  let totalProductsEvaluated = 0;
  const t0 = process.hrtime.bigint();
  const job = withoutHeapEquality(prepareJsonSynthesisJob(parseJsonSynthesisSpec(JSON.stringify(spec))));
  let result = null;
  let error = null;
  try {
    result = synthesizeWithMeasures(raw, job, {
      ...budget,
      recursiveArgCostMode: "passthrough",
      onDiagnostics: (d) => {
        statuses.push(d.status);
        const lvls = d.levels ?? [];
        if (lvls.length > 0) {
          maxReachedLevel = Math.max(maxReachedLevel, lvls[lvls.length - 1].level);
        }
        totalProductsEvaluated += lvls.reduce(
          (s, l) => s + l.related.productsEvaluated + l.unrelated.productsEvaluated,
          0,
        );
      },
    });
  } catch (e) {
    error = String(e?.stack ?? e);
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  rows.push({
    problem: name,
    problemKind: raw.problemKind,
    success: result !== null,
    ms,
    statuses,
    maxReachedLevel,
    totalProductsEvaluated,
    error,
    cost: result?.cost ?? null,
    level: result?.depth ?? null,
    measure: result === null ? null : result.measure,
    term: result ? showTerm(result.body) : null,
    bodyAst: result ? result.body : null,
    recursive: result ? showTerm(result.body).includes(`${job.functionName}(`) : false,
  });
}

console.log(
  JSON.stringify({
    method,
    nDemos,
    ...budget,
    recursiveArgCostMode: "passthrough",
    componentMode: "minimal-heap",
    success: rows.every((r) => r.success),
    ms: rows.reduce((s, r) => s + r.ms, 0),
    rows,
  }),
);
