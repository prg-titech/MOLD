// 論文の8メソッドについて、保存した結果と今回の合成結果を照合する。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const recordsFlag = argv.indexOf("--records");
const recordsDir = recordsFlag >= 0
  ? path.resolve(argv[recordsFlag + 1])
  : path.resolve(here, "../../docs/evaluation_cases/paper/expected");
const outDir = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--records");
if (!outDir) {
  console.error("usage: compare_paper_table.mjs <outDir> [--records <recordsDir>]");
  process.exit(2);
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const readJsonl = (file) =>
  fs.readFileSync(file, "utf8").split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));

const problems = [];
const problem = (text) => problems.push(text);

const key = (r) => `${r.slug}/${r.seq}_N${r.n}`;
const firstRun = (r) => r.runs?.[0] ?? null;

const compareMoldResults = (label, recorded, fresh) => {
  const freshByKey = new Map(fresh.results.map((r) => [key(r), r]));
  for (const rec of recorded.results) {
    const k = key(rec);
    const neu = freshByKey.get(k);
    if (!neu || !firstRun(neu)) {
      problem(`${label} ${k}: 再計測の結果がない`);
      continue;
    }
    const a = firstRun(rec);
    const b = firstRun(neu);
    for (const field of ["passAll", "rejectedAtTemplate", "validation", "holes", "hasNth"]) {
      if (a[field] !== b[field]) problem(`${label} ${k}: ${field} が記録 ${JSON.stringify(a[field])}、再計測 ${JSON.stringify(b[field])}`);
    }
    if (a.heldout.agree !== b.heldout.agree || a.heldout.total !== b.heldout.total) {
      problem(`${label} ${k}: 実演外検査が記録 ${a.heldout.agree}/${a.heldout.total}、再計測 ${b.heldout.agree}/${b.heldout.total}`);
    }
    if (neu.passAllEveryRun === false) problem(`${label} ${k}: 再計測の回によって合否が変わった`);
    if (a.passAll) {
      const terms = (x) => JSON.stringify((x.escherResults ?? []).map((e) => [e.name, e.success, e.rendered]));
      if (terms(a) !== terms(b)) problem(`${label} ${k}: 穴の式が記録と異なる`);
      if (a.composedMethodCode !== b.composedMethodCode) problem(`${label} ${k}: 組み立てたメソッドのコードが記録と異なる`);
    }
  }
  for (const k of freshByKey.keys()) {
    if (!recorded.results.some((r) => key(r) === k)) problem(`${label} ${k}: 記録にない構成が再計測にある`);
  }
};

const compareBaseline = (recorded, fresh) => {
  const freshByMethod = new Map(fresh.map((r) => [r.method, r]));
  for (const rec of recorded) {
    const neu = freshByMethod.get(rec.method);
    if (!neu) {
      problem(`AscendRec ${rec.method}: 再計測の結果がない`);
      continue;
    }
    if (rec.nDemos !== neu.nDemos) problem(`AscendRec ${rec.method}: 実演数が記録 ${rec.nDemos}、再計測 ${neu.nDemos}`);
    if (rec.success !== neu.success) problem(`AscendRec ${rec.method}: 成否が記録 ${rec.success}、再計測 ${neu.success}`);
    if (rec.success) {
      const terms = (x) => JSON.stringify((x.rows ?? []).map((row) => [row.problem, row.success, row.term]));
      if (terms(rec) !== terms(neu)) problem(`AscendRec ${rec.method}: 式が記録と異なる`);
    }
  }
};

const rec = {
  mold: readJson(path.join(recordsDir, "mold.json")),
  one: readJson(path.join(recordsDir, "one.json")),
  oneRotateLeft: readJson(path.join(recordsDir, "one_rotateLeft.json")),
  baseline: readJsonl(path.join(recordsDir, "baseline.jsonl")),
};

const neu = {
  mold: readJson(path.join(outDir, "mold.json")),
  one: readJson(path.join(outDir, "one.json")),
  oneRotateLeft: readJson(path.join(outDir, "one_rotateLeft.json")),
  baseline: readJsonl(path.join(outDir, "baseline.jsonl")),
  baselineRepeats: fs.existsSync(path.join(outDir, "baseline_repeats.jsonl"))
    ? readJsonl(path.join(outDir, "baseline_repeats.jsonl"))
    : [],
};

compareMoldResults("MOLD", rec.mold, neu.mold);
compareMoldResults("MOLD（実演1個）", rec.one, neu.one);
compareMoldResults("MOLD（実演1個、rotateLeft）", rec.oneRotateLeft, neu.oneRotateLeft);
compareBaseline(rec.baseline, neu.baseline);
for (const r of neu.baselineRepeats) {
  const first = neu.baseline.find((x) => x.method === r.method);
  if (!first || first.success !== r.success || (r.success && JSON.stringify(first.rows.map((x) => x.term)) !== JSON.stringify(r.rows.map((x) => x.term)))) {
    problem(`AscendRec ${r.method}: 再計測の回によって成否か式が変わった`);
  }
}

if (problems.length) {
  console.error(`\n不一致 ${problems.length} 件:`);
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
console.log("8メソッドの照合に合格しました。");
