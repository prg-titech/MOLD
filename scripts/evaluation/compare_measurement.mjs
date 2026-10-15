#!/usr/bin/env node
// Compares a new measurement (mold_<case>.json, baseline_<method>.json) with the two saved ones:
// b42d9ca (2026-10-14) and 494d6d4 (2026-10-15). Solved repetitions and found terms are compared;
// medians are listed side by side for information only. Equal times are not expected: the
// machine is not isolated and medians differed by up to 2.5x between the two saved runs.
//
// Usage (from the repository root): node scripts/evaluation/compare_measurement.mjs <newMeasurementDir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const fresh = process.argv[2];
const saved = {
  b42d9ca: "docs/evaluation_cases/reruns/2026-10-14-fresh-recording/measurements",
  "494d6d4": "docs/evaluation_cases/reruns/2026-10-15-fixed-494d6d4/remeasure",
};
const files = ["insert_general", "append", "popBack", "prepend", "setAt"].map((c) => `mold_${c}.json`)
  .concat(["insert", "append", "popBack", "prepend", "setAt"].map((m) => `baseline_${m}.json`));
const terms = (m) => m.tasks.map((t) => [...new Set(m.repetitions.map((r) => r.tasks.find((x) => x.task === t).term))]);
const rows = files.map((f) => {
  const n = JSON.parse(readFileSync(join(fresh, f), "utf8"));
  const row = { file: f, tasks: n.tasks, config: n.config, solved: { new: n.solved_repetitions }, median_ms: { new: n.method_total_ms.median }, same_terms_as: {}, same_solved_as: {} };
  for (const [rev, dir] of Object.entries(saved)) {
    const o = JSON.parse(readFileSync(join(dir, f), "utf8"));
    row.solved[rev] = o.solved_repetitions;
    row.median_ms[rev] = o.method_total_ms.median;
    row.same_solved_as[rev] = o.solved_repetitions === n.solved_repetitions;
    row.same_terms_as[rev] = JSON.stringify(terms(o)) === JSON.stringify(terms(n));
  }
  return row;
});
writeFileSync(join(fresh, "comparison.json"), JSON.stringify(rows, null, 2) + "\n");
for (const r of rows) {
  console.log(r.file.padEnd(26), "solved", `${r.solved.b42d9ca}/${r.solved["494d6d4"]}/${r.solved.new}`,
    "terms same as b42d9ca/494d6d4:", `${r.same_terms_as.b42d9ca}/${r.same_terms_as["494d6d4"]}`,
    "median ms", `${r.median_ms.b42d9ca} / ${r.median_ms["494d6d4"]} / ${r.median_ms.new}`);
}
