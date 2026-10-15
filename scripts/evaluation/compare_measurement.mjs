#!/usr/bin/env node
// Compares a new measurement (mold_<case>.json, baseline_<method>.json) with the two saved ones:
// b42d9ca (2026-10-14) and 494d6d4 (2026-10-15), and exits non-zero unless it reproduces them.
//
// A file reproduces the saved ones when it has the same side, method, tasks and search settings
// (maxCost, timeoutMs, searchSizeFactor, no translation), the same number of repetitions, the same
// number of solved repetitions and the same terms per task. Medians are listed for information
// only: equal times are not expected (the machine is not isolated; medians differed by up to 2.5x
// between the two saved runs). The known unsolved baseline methods reproduce when they are again
// unsolved in every repetition.
//
// With --tool-check, a run with a different number of repetitions (e.g. REPS=1) is compared by
// the fraction of solved repetitions instead. It checks the tooling only; comparison.json records
// "mode": "tool-check" and "reproduction": false.
//
// Usage (from the repository root):
//   node scripts/evaluation/compare_measurement.mjs <newMeasurementDir> [--tool-check]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const toolCheck = args.includes("--tool-check");
const fresh = args.find((a) => !a.startsWith("--"));
if (!fresh) {
  console.error("usage: compare_measurement.mjs <newMeasurementDir> [--tool-check]");
  process.exit(2);
}
const saved = {
  b42d9ca: "docs/evaluation_cases/reruns/2026-10-14-fresh-recording/measurements",
  "494d6d4": "docs/evaluation_cases/reruns/2026-10-15-fixed-494d6d4/remeasure",
};
const files = ["insert_general", "append", "popBack", "prepend", "setAt"].map((c) => `mold_${c}.json`)
  .concat(["insert", "append", "popBack", "prepend", "setAt"].map((m) => `baseline_${m}.json`));
const terms = (m) => m.tasks.map((t) => [...new Set(m.repetitions.map((r) => r.tasks.find((x) => x.task === t)?.term ?? null))]);
const searchSettings = (c) => JSON.stringify([c?.maxCost, c?.timeoutMs, c?.searchSizeFactor, c?.translation]);
const load = (path) => JSON.parse(readFileSync(path, "utf8"));

const rows = files.map((f) => {
  const row = { file: f, problems: [] };
  let n;
  try {
    n = load(join(fresh, f));
  } catch (e) {
    row.problems.push(`new measurement unreadable: ${e.message}`);
    return row;
  }
  Object.assign(row, { tasks: n.tasks, config: n.config, solved: { new: n.solved_repetitions }, median_ms: { new: n.method_total_ms?.median }, same_terms_as: {}, same_solved_as: {} });
  const reps = n.repetitions?.length ?? 0;
  if (reps === 0 || reps !== n.config?.repetitions) row.problems.push(`${reps} repetitions recorded, config says ${n.config?.repetitions}`);
  for (const [rev, dir] of Object.entries(saved)) {
    const o = load(join(dir, f));
    row.solved[rev] = o.solved_repetitions;
    row.median_ms[rev] = o.method_total_ms.median;
    if (n.side !== o.side || n.method !== o.method) row.problems.push(`side/method ${n.side}/${n.method} differ from ${rev}`);
    if (JSON.stringify(n.tasks) !== JSON.stringify(o.tasks)) row.problems.push(`tasks differ from ${rev}`);
    if (searchSettings(n.config) !== searchSettings(o.config)) row.problems.push(`search settings ${searchSettings(n.config)} differ from ${rev}`);
    if (!toolCheck && n.config?.repetitions !== o.config.repetitions) {
      row.problems.push(`${n.config?.repetitions} repetitions, ${rev} has ${o.config.repetitions} (use --tool-check for a tooling check)`);
    }
    // Solved counts are compared directly; in a tool check, as a fraction of the repetitions.
    row.same_solved_as[rev] = toolCheck
      ? reps > 0 && n.solved_repetitions * o.config.repetitions === o.solved_repetitions * reps
      : n.solved_repetitions === o.solved_repetitions;
    row.same_terms_as[rev] = JSON.stringify(terms(o)) === JSON.stringify(terms(n));
    if (!row.same_solved_as[rev]) row.problems.push(`solved ${n.solved_repetitions}/${reps}, ${rev} ${o.solved_repetitions}/${o.config.repetitions}`);
    if (!row.same_terms_as[rev]) row.problems.push(`terms differ from ${rev}`);
  }
  return row;
});
const passed = rows.every((r) => r.problems.length === 0);
const result = { mode: toolCheck ? "tool-check" : "reproduction", reproduction: passed && !toolCheck, passed, rows };
writeFileSync(join(fresh, "comparison.json"), JSON.stringify(result, null, 2) + "\n");
for (const r of rows) {
  if (!r.solved) { console.log(r.file.padEnd(26), "FAIL", r.problems.join("; ")); continue; }
  console.log(r.file.padEnd(26), r.problems.length ? "FAIL" : "ok  ", "solved", `${r.solved.b42d9ca}/${r.solved["494d6d4"]}/${r.solved.new}`,
    "terms same as b42d9ca/494d6d4:", `${r.same_terms_as.b42d9ca}/${r.same_terms_as["494d6d4"]}`,
    "median ms", `${r.median_ms.b42d9ca} / ${r.median_ms["494d6d4"]} / ${r.median_ms.new}`, r.problems.length ? "| " + r.problems.join("; ") : "");
}
if (!passed) {
  console.error(`compare_measurement: ${rows.filter((r) => r.problems.length).length} of ${rows.length} files do not reproduce the saved measurements`);
  process.exit(1);
}
console.log(toolCheck
  ? "compare_measurement: tool check passed (not a reproduction of the 10-repetition measurement)"
  : "compare_measurement: solved counts and terms reproduce both saved measurements under the same tasks and settings");
