// Exit-code tests of the evaluation scripts. Run from the repository root:
//   node --test scripts/evaluation/evaluation-scripts.test.mjs
// The tests that run the real examples/run_payload need cargo and a built external/escher-ts
// and are skipped without the latter. Every modification is made to copies in a temporary
// directory; the saved records are only read.
import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const scripts = resolve(process.env.EVAL_SCRIPTS_DIR ?? "scripts/evaluation");
const records = "docs/evaluation_cases/reruns";
const temps = [];
const temp = () => { const d = mkdtempSync(join(tmpdir(), "mold-eval-test-")); temps.push(d); return d; };
after(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }); });
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20, ...opts });
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const editJson = (p, f) => { const j = readJson(p); f(j); writeFileSync(p, JSON.stringify(j, null, 2) + "\n"); };

describe("compare_measurement.mjs", () => {
  const savedRun = `${records}/2026-10-15-fixed-494d6d4/remeasure`;
  const freshCopy = () => {
    const d = temp();
    for (const f of readdirSync(savedRun).filter((f) => /^(mold|baseline)_.*\.json$/.test(f))) cpSync(join(savedRun, f), join(d, f));
    return d;
  };
  const compare = (d, ...extra) => {
    const r = run("node", [join(scripts, "compare_measurement.mjs"), d, ...extra]);
    assert.ok(existsSync(join(d, "comparison.json")), "comparison.json must be written");
    return { ...r, report: readJson(join(d, "comparison.json")) };
  };
  const failsWith = (d, file, pattern, ...extra) => {
    const r = compare(d, ...extra);
    assert.notEqual(r.status, 0, r.stdout);
    const row = r.report.rows.find((x) => x.file === file);
    assert.ok(row.problems.some((p) => pattern.test(p)), JSON.stringify(row.problems));
    assert.equal(r.report.reproduction, false);
  };

  test("a measurement equal to the saved ones passes as a reproduction", () => {
    const r = compare(freshCopy());
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.report.mode, "reproduction");
    assert.equal(r.report.reproduction, true);
  });
  test("a different solved count fails", () => {
    const d = freshCopy();
    editJson(join(d, "mold_append.json"), (j) => { j.solved_repetitions = 9; });
    failsWith(d, "mold_append.json", /solved 9\/10/);
  });
  test("a known unsolved baseline method that is now solved fails", () => {
    const d = freshCopy();
    editJson(join(d, "baseline_insert.json"), (j) => { j.solved_repetitions = 10; });
    failsWith(d, "baseline_insert.json", /solved 10\/10/);
  });
  test("a different term in one repetition fails", () => {
    const d = freshCopy();
    editJson(join(d, "mold_setAt.json"), (j) => { j.repetitions[3].tasks[0].term = "@a"; });
    failsWith(d, "mold_setAt.json", /terms differ/);
  });
  test("different search settings fail", () => {
    const d = freshCopy();
    editJson(join(d, "baseline_popBack.json"), (j) => { j.config.maxCost = 20; });
    failsWith(d, "baseline_popBack.json", /search settings/);
  });
  test("different tasks fail", () => {
    const d = freshCopy();
    editJson(join(d, "baseline_prepend.json"), (j) => { j.tasks = ["prepend-fixed-env-pair"]; });
    failsWith(d, "baseline_prepend.json", /tasks differ/);
  });
  test("a missing measurement fails and the report is still written", () => {
    const d = freshCopy();
    rmSync(join(d, "mold_popBack.json"));
    failsWith(d, "mold_popBack.json", /unreadable/);
  });
  const oneRepetition = () => {
    const d = freshCopy();
    for (const f of readdirSync(d)) {
      editJson(join(d, f), (j) => {
        j.repetitions = j.repetitions.slice(0, 1);
        j.config.repetitions = 1;
        j.solved_repetitions = j.repetitions[0].all_solved ? 1 : 0;
      });
    }
    return d;
  };
  test("one repetition is not accepted as a reproduction", () => {
    failsWith(oneRepetition(), "mold_insert_general.json", /1 repetitions.*--tool-check/);
  });
  test("one repetition passes a tool check, reported as not a reproduction", () => {
    const r = compare(oneRepetition(), "--tool-check");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.report.mode, "tool-check");
    assert.equal(r.report.reproduction, false);
    assert.match(r.stdout, /not a reproduction/);
  });
  test("a tool check still fails on a different outcome", () => {
    const d = oneRepetition();
    editJson(join(d, "mold_prepend.json"), (j) => { j.solved_repetitions = 0; });
    failsWith(d, "mold_prepend.json", /solved 0\/1/, "--tool-check");
  });
});

describe("regenerate.mjs", () => {
  // A copy of the recordings that regenerate.mjs reads (requests, recorded tasks and responses).
  const recordsCopy = () => {
    const d = temp();
    for (const sub of ["2026-10-14-fresh-recording", "2026-10-15-fixed-494d6d4", "2026-10-15-rotate-right-494d6d4", "2026-10-15-rotate-right-4demos-494d6d4"]) {
      cpSync(join(records, sub), join(d, sub), { recursive: true });
    }
    return d;
  };
  // Stand-in for run_payload: prints the recorded response of the request's recording (insert's
  // for its first attempt, whose record is the old rejection) and writes the recorded task where
  // the real one writes it. FAKE_MUTATE alters the output for recordings whose path contains "match".
  const fakeRunPayload = (copy) => {
    const exe = join(temp(), "run_payload");
    writeFileSync(exe, `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const rel = path.relative(${JSON.stringify(copy)}, path.dirname(path.resolve(process.argv[2])));
const src = path.join(${JSON.stringify(resolve(records))}, rel.endsWith("attempt1_constructor_val0") ? path.dirname(rel) : rel);
const m = JSON.parse(process.env.FAKE_MUTATE || "{}");
const hit = m.match && rel.includes(m.match);
if (hit && m.exit) { console.error("fake failure"); process.exit(m.exit); }
const response = JSON.parse(fs.readFileSync(path.join(src, "response.json"), "utf8"));
const task = "target/escher/ts/fake_" + rel.replace(/[^A-Za-z0-9]/g, "_") + ".json";
fs.mkdirSync("target/escher/ts", { recursive: true });
fs.copyFileSync(path.join(src, "mold_escher_tasks.json"), task);
response.list_environment_info = "escher-ts task JSON saved: " + task;
if (hit && m.validation) Object.assign(response.validation, m.validation);
console.log("--- fake run_payload ---");
console.log(hit && m.http ? m.http : "HTTP 200 OK");
console.log(JSON.stringify(response, null, 2));
`);
    chmodSync(exe, 0o755);
    return exe;
  };
  const regenerate = (copy, { exe, env = {}, cwd } = {}) => {
    const out = temp();
    const args = [join(scripts, "regenerate.mjs"), out, "--records", copy];
    if (exe) args.push("--run-payload", exe);
    const r = run("node", args, { cwd: cwd ?? temp(), env: { ...process.env, ...env } });
    assert.ok(existsSync(join(out, "regeneration.json")), "regeneration.json must be written: " + r.stderr);
    return { ...r, report: readJson(join(out, "regeneration.json")) };
  };
  const failsWith = (r, recordingPart, pattern) => {
    assert.notEqual(r.status, 0, r.stdout);
    assert.equal(r.report.passed, false);
    const row = r.report.rows.find((x) => x.recording.endsWith(recordingPart));
    assert.ok(row && row.problems.some((p) => pattern.test(p)), JSON.stringify(row?.problems));
  };

  test("recorded outputs pass every check", () => {
    const copy = recordsCopy();
    const r = regenerate(copy, { exe: fakeRunPayload(copy) });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.report.passed, true);
    assert.equal(r.report.rows.length, 12);
  });
  test("a changed recorded task fails", () => {
    const copy = recordsCopy();
    const exe = fakeRunPayload(copy);
    writeFileSync(join(copy, "2026-10-14-fresh-recording/insert_general/mold_escher_tasks.json"),
      readFileSync(join(copy, "2026-10-14-fresh-recording/insert_general/mold_escher_tasks.json"), "utf8") + " ");
    failsWith(regenerate(copy, { exe }), "fresh-recording/insert_general", /task_byte_identical_to_record/);
  });
  test("changed helper code fails", () => {
    const copy = recordsCopy();
    const exe = fakeRunPayload(copy);
    editJson(join(copy, "2026-10-14-fresh-recording/append/response.json"), (j) => { j.code[0] += " "; });
    failsWith(regenerate(copy, { exe }), "fresh-recording/append", /helper_code_equal_record/);
  });
  test("a changed term fails", () => {
    const copy = recordsCopy();
    const exe = fakeRunPayload(copy);
    editJson(join(copy, "2026-10-15-rotate-right-4demos-494d6d4/rotateRight/response.json"), (j) => {
      j.escher_results[1].rendered = j.escher_results[1].rendered.replace(/=\n.*$/s, "=\n  @thisRef");
    });
    failsWith(regenerate(copy, { exe }), "rotate-right-4demos-494d6d4/rotateRight", /helper_terms_equal_record/);
  });
  test("a changed composed method fails", () => {
    const copy = recordsCopy();
    const exe = fakeRunPayload(copy);
    editJson(join(copy, "2026-10-15-fixed-494d6d4/insert_swapped/response.json"), (j) => { j.composed_method_code += "\n"; });
    failsWith(regenerate(copy, { exe }), "insert_swapped", /composed_method_equal_record/);
  });
  test("failed validation fails", () => {
    const copy = recordsCopy();
    const r = regenerate(copy, { exe: fakeRunPayload(copy), env: { FAKE_MUTATE: JSON.stringify({ match: "popBack", validation: { status: "failed" } }) } });
    failsWith(r, "fresh-recording/popBack", /validation failed/);
  });
  test("fewer validated demonstrations than demonstrated fails", () => {
    const copy = recordsCopy();
    const r = regenerate(copy, { exe: fakeRunPayload(copy), env: { FAKE_MUTATE: JSON.stringify({ match: "prepend", validation: { checked_demonstrations: 1 } }) } });
    failsWith(r, "fresh-recording/prepend", /checked 1 of 2/);
  });
  test("insert's first attempt must now pass, not repeat the recorded HTTP 400", () => {
    const copy = recordsCopy();
    const r = regenerate(copy, { exe: fakeRunPayload(copy), env: { FAKE_MUTATE: JSON.stringify({ match: "attempt1", http: "HTTP 400 Bad Request" }) } });
    failsWith(r, "attempt1_constructor_val0", /expected HTTP 200/);
  });
  test("a crash of run_payload fails and the report is still written", () => {
    const copy = recordsCopy();
    const r = regenerate(copy, { exe: fakeRunPayload(copy), env: { FAKE_MUTATE: JSON.stringify({ match: "rotate-right-494d6d4", exit: 3 }) } });
    failsWith(r, "rotate-right-494d6d4/rotateRight", /run failed/);
  });

  const escherBuilt = existsSync("external/escher-ts/dist/index.js");
  test("the real run_payload reproduces the records", { skip: !escherBuilt && "external/escher-ts is not built" }, () => {
    const r = regenerate(recordsCopy(), { cwd: root });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.report.passed, true);
  });
  test("the real run_payload does not match a changed record", { skip: !escherBuilt && "external/escher-ts is not built" }, () => {
    const copy = recordsCopy();
    editJson(join(copy, "2026-10-14-fresh-recording/setAt/response.json"), (j) => { j.code[1] = j.code[1].replace("return", "return /* changed */"); });
    failsWith(regenerate(copy, { cwd: root }), "fresh-recording/setAt", /helper_code_equal_record/);
  });
});

describe("reproduce.sh", () => {
  const R = "docs/evaluation_cases/reruns";
  // A tree with reproduce.sh and stand-ins for every command it runs. FAIL_STEP=<name> makes that
  // stand-in exit 3; MISMATCH=<name> makes it write output that differs from the record.
  const stub = (name, body = "") => `import fs from "node:fs"; import path from "node:path";
fs.appendFileSync(process.env.STUB_LOG, ${JSON.stringify(name)} + " " + process.argv.slice(2).join(" ") + "\\n");
if (process.env.FAIL_STEP === ${JSON.stringify(name)}) { console.error("${name} failed"); process.exit(3); }
const content = process.env.MISMATCH === ${JSON.stringify(name)} ? "different\\n" : ${JSON.stringify(name)} + "\\n";
${body}
`;
  const tree = () => {
    const d = temp();
    const put = (p, s) => { mkdirSync(dirname(join(d, p)), { recursive: true }); writeFileSync(join(d, p), s); };
    cpSync(join(scripts, "reproduce.sh"), join(d, "scripts/evaluation/reproduce.sh"));
    put("external/escher-ts/dist/index.js", "");
    put("docs/evaluation_cases/nonseparated_general_components/tasks.json", "[]");
    put("scripts/evaluation/regenerate.mjs", stub("regenerate", `for (const c of ["insert_general","append","popBack","prepend","setAt","rotateRight_4demos"]) { fs.mkdirSync(path.join(process.argv[2], "regenerated", c), { recursive: true }); fs.writeFileSync(path.join(process.argv[2], "regenerated", c, "tasks.json"), "[]"); }`));
    put(`${R}/2026-10-15-fixed-494d6d4/remeasure/measure_method_level.mjs`, stub("measure", `fs.writeFileSync(process.argv[process.argv.indexOf("--out") + 1], "{}"); console.log("measured");`));
    put(`${R}/2026-10-15-fixed-494d6d4/remeasure/summarize.mjs`, stub("summarize"));
    put("scripts/evaluation/compare_measurement.mjs", stub("compare"));
    put(`${R}/2026-10-14-fresh-recording/check_baseline_spec.mjs`, stub("spec", `fs.writeFileSync(path.join(process.argv[2], "baseline_spec_check.json"), content);`));
    put(`${R}/2026-10-14-fresh-recording/baseline_spec_check.json`, "spec\n");
    for (const c of ["insert_general", "append", "popBack", "prepend", "setAt"]) put(`${R}/2026-10-14-fresh-recording/${c}/raw_request.json`, "{}");
    for (const v of ["rotate-right-494d6d4", "rotate-right-4demos-494d6d4"]) {
      put(`${R}/2026-10-15-${v}/check_rotate.mjs`, stub("rotate", `fs.writeFileSync(path.join(process.argv[2], "node_rerun_result.json"), content);`));
      put(`${R}/2026-10-15-${v}/rotateRight/source_after.js`, "");
      put(`${R}/2026-10-15-${v}/rotateRight/node_rerun_result.json`, "rotate\n");
    }
    put(`${R}/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.mjs`, stub("diagnose", `fs.writeFileSync(process.argv[3], content);`));
    put(`${R}/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.json`, "diagnose\n");
    return d;
  };
  const shells = ["sh", ...(run("sh", ["-c", "command -v dash"]).status === 0 ? ["dash"] : [])];
  const reproduce = (shell, env = {}) => {
    const d = tree();
    const log = join(d, "stub.log");
    writeFileSync(log, "");
    const r = run(shell, ["scripts/evaluation/reproduce.sh", "out"], { cwd: d, env: { ...process.env, REPS: "", STUB_LOG: log, ...env } });
    return { ...r, calls: readFileSync(log, "utf8") };
  };
  const passedLine = /Reproduction checks passed|Tool check passed/;
  for (const shell of shells) {
    test(`${shell}: all steps passing gives 0 and a reproduction message`, () => {
      const r = reproduce(shell, { REPS: "10" });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /Reproduction checks passed/);
      assert.match(r.calls, /^compare out\/measurements$/m);
    });
    test(`${shell}: REPS=1 is reported as a tool check, not a reproduction`, () => {
      const r = reproduce(shell, { REPS: "1" });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /Tool check passed with REPS=1; this is not a reproduction/);
      assert.doesNotMatch(r.stdout, /Reproduction checks passed/);
      assert.match(r.calls, /^compare out\/measurements --tool-check$/m);
    });
    for (const step of ["regenerate", "measure", "summarize", "compare", "spec", "rotate", "diagnose"]) {
      test(`${shell}: a failing ${step} stops the run with a non-zero status`, () => {
        const r = reproduce(shell, { REPS: "10", FAIL_STEP: step });
        assert.notEqual(r.status, 0, r.stdout);
        assert.doesNotMatch(r.stdout, passedLine);
        assert.match(r.stderr, /reproduce: FAILED/);
      });
    }
    test(`${shell}: a failing measurement stops before the comparison`, () => {
      const r = reproduce(shell, { REPS: "10", FAIL_STEP: "measure" });
      assert.notEqual(r.status, 0);
      assert.doesNotMatch(r.calls, /^compare /m);
      assert.equal(r.calls.match(/^measure /gm).length, 1);
    });
    for (const step of ["spec", "rotate", "diagnose"]) {
      test(`${shell}: output differing from the record (${step}) gives a non-zero status`, () => {
        const r = reproduce(shell, { REPS: "10", MISMATCH: step });
        assert.notEqual(r.status, 0, r.stdout);
        assert.doesNotMatch(r.stdout, passedLine);
        assert.match(r.stderr, /differs from the record/);
      });
    }
  }
});
