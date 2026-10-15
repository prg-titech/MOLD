#!/usr/bin/env node
// Regenerates the escher-ts tasks and the synthesized code from every recorded Kanon request
// with this checkout's native path (examples/run_payload), compares them with the saved
// records, and exits non-zero unless every check below holds. regeneration.json is written in
// every case. The native path uses the adapter defaults (maxCost=20, timeoutMs=2000), as the
// server did when the requests were recorded.
//
// Checks per recording: HTTP 200; whole-method validation "passed" for as many demonstrations as
// the request has; the task file byte-identical to the recorded mold_escher_tasks.json; helper
// terms, helper code and composed method equal to the recorded response.json. Agreement with a
// record is not correctness: the rotateRight records are known to be wrong on inputs that were
// not demonstrated, and reproducing them means reproducing those terms.
//
// insert's first recording (constructor sets val = 0) was rejected at b42d9ca with HTTP 400; that
// rejection was a defect. It is not compared with the record; the current HTTP 200 and passing
// validation of all demonstrations are checked instead.
//
// Usage (from the repository root, after building escher-ts):
//   node scripts/evaluation/regenerate.mjs <outDir> [--records <dir>] [--run-payload <exe>]
// --records replaces docs/evaluation_cases/reruns and --run-payload replaces the cargo-built
// examples/run_payload; both exist for the tests of this script.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const runs = option("--records") ?? "docs/evaluation_cases/reruns";
let runPayload = option("--run-payload");
const outDir = args[0] ?? "target/evaluation";
const recordings = {
  insert_general: `${runs}/2026-10-14-fresh-recording/insert_general`,
  append: `${runs}/2026-10-14-fresh-recording/append`,
  popBack: `${runs}/2026-10-14-fresh-recording/popBack`,
  prepend: `${runs}/2026-10-14-fresh-recording/prepend`,
  setAt: `${runs}/2026-10-14-fresh-recording/setAt`,
  insert_unrelated: `${runs}/2026-10-15-fixed-494d6d4/insert_unrelated`,
  insert_swapped: `${runs}/2026-10-15-fixed-494d6d4/insert_swapped`,
  append_unrelated: `${runs}/2026-10-15-fixed-494d6d4/append_unrelated`,
  append_swapped: `${runs}/2026-10-15-fixed-494d6d4/append_swapped`,
  rotateRight_3demos: `${runs}/2026-10-15-rotate-right-494d6d4/rotateRight`,
  rotateRight_4demos: `${runs}/2026-10-15-rotate-right-4demos-494d6d4/rotateRight`,
};
const knownWrongOutsideDemonstrations = new Set(["rotateRight_3demos", "rotateRight_4demos"]);
const attempt1 = `${runs}/2026-10-14-fresh-recording/insert_general/attempt1_constructor_val0`;

const rows = [];
const writeReport = () => {
  mkdirSync(outDir, { recursive: true });
  const failed = rows.filter((r) => r.problems.length > 0).length;
  writeFileSync(join(outDir, "regeneration.json"), JSON.stringify({ passed: failed === 0 && rows.length > 0, failed, rows }, null, 2) + "\n");
  return failed;
};

if (!runPayload) {
  try {
    execFileSync("cargo", ["build", "--locked", "--quiet", "--example", "run_payload"], { stdio: "inherit" });
  } catch (e) {
    rows.push({ recording: "(build)", problems: [`cargo build failed: ${e.message}`] });
    writeReport();
    process.exit(1);
  }
  runPayload = "target/debug/examples/run_payload";
}
const env = { ...process.env };
for (const k of ["ESCHER_TS_MAX_COST", "ESCHER_TS_TIMEOUT_MS", "ESCHER_TS_SEARCH_SIZE_FACTOR"]) delete env[k];
const terms = (r) => (r.escher_results ?? []).map((e) => (e.success ? e.rendered.split("=\n")[1]?.trim() ?? null : null));

// Runs one request and checks what every recording must satisfy now.
const run = (name, dir) => {
  const row = { recording: dir, problems: [] };
  rows.push(row);
  const caseOut = join(outDir, "regenerated", name);
  mkdirSync(caseOut, { recursive: true });
  let response;
  try {
    row.demonstrations = JSON.parse(readFileSync(join(dir, "raw_request.json"), "utf8")).method_calls.length;
    const stdout = execFileSync(runPayload, [join(dir, "raw_request.json")], { env, maxBuffer: 64 << 20 }).toString();
    writeFileSync(join(caseOut, "run_payload_output.txt"), stdout);
    const at = stdout.search(/^HTTP \d+/m);
    if (at < 0) throw new Error("no HTTP status line in run_payload output");
    row.http = stdout.slice(at, stdout.indexOf("\n", at)).trim();
    response = JSON.parse(stdout.slice(stdout.indexOf("\n", at) + 1));
    writeFileSync(join(caseOut, "response.json"), JSON.stringify(response, null, 2) + "\n");
  } catch (e) {
    row.problems.push(`run failed: ${e.message.split("\n")[0]}`);
    return null;
  }
  row.validation = response.validation ?? null;
  row.helper_terms = terms(response);
  if (!/^HTTP 200\b/.test(row.http)) row.problems.push(`expected HTTP 200, got ${row.http}`);
  if (row.validation?.status !== "passed") row.problems.push(`validation ${row.validation?.status ?? "missing"}`);
  if (row.validation?.checked_demonstrations !== row.demonstrations) {
    row.problems.push(`validation checked ${row.validation?.checked_demonstrations} of ${row.demonstrations} demonstrations`);
  }
  if (!response.composed_method_code) row.problems.push("no composed method");
  return response;
};

for (const [name, dir] of Object.entries(recordings)) {
  const response = run(name, dir);
  const row = rows.at(-1);
  if (knownWrongOutsideDemonstrations.has(name)) {
    row.note = "The recorded method passes on its demonstrations and is known to be wrong on other inputs; agreement with the record reproduces that result.";
  }
  if (response) {
    const taskPath = /target\/escher\/ts\/[^\s"']+\.json/.exec(response.list_environment_info ?? "")?.[0];
    const task = taskPath && existsSync(taskPath) ? readFileSync(taskPath) : null;
    if (task) copyFileSync(taskPath, join(outDir, "regenerated", name, "tasks.json"));
    const saved = JSON.parse(readFileSync(join(dir, "response.json"), "utf8"));
    Object.assign(row, {
      task_file_nonempty: !!task && task.length > 0,
      task_byte_identical_to_record: !!task && task.length > 0 && task.equals(readFileSync(join(dir, "mold_escher_tasks.json"))),
      helper_terms_equal_record: JSON.stringify(terms(response)) === JSON.stringify(terms(saved)),
      helper_code_equal_record: JSON.stringify(response.code) === JSON.stringify(saved.code),
      composed_method_equal_record: response.composed_method_code === saved.composed_method_code,
    });
    for (const k of ["task_file_nonempty", "task_byte_identical_to_record", "helper_terms_equal_record", "helper_code_equal_record", "composed_method_equal_record"]) {
      if (!row[k]) row.problems.push(`${k} is false`);
    }
  }
  console.log(name.padEnd(20), row.problems.length ? "FAIL" : "ok  ", row.http ?? "-", row.validation?.status ?? "-",
    `${row.validation?.checked_demonstrations ?? "-"}/${row.demonstrations ?? "-"}`, row.problems.length ? "| " + row.problems.join("; ") : "task and code equal the record");
}
{
  run("insert_attempt1_constructor_val0", attempt1);
  const row = rows.at(-1);
  row.recorded_outcome = existsSync(join(attempt1, "http_status.txt")) ? readFileSync(join(attempt1, "http_status.txt"), "utf8").trim() : null;
  row.note = "The recorded HTTP 400 was a defect of b42d9ca (addEdge over an unwritten new C() default); HTTP 200 and passing validation are expected now, not agreement with the record.";
  console.log("insert attempt1".padEnd(20), row.problems.length ? "FAIL" : "ok  ", row.http ?? "-", row.validation?.status ?? "-",
    `${row.validation?.checked_demonstrations ?? "-"}/${row.demonstrations ?? "-"}`, row.problems.length ? "| " + row.problems.join("; ") : "(recorded: HTTP 400; not compared)");
}
const failed = writeReport();
if (failed > 0) {
  console.error(`regenerate: ${failed} of ${rows.length} recordings failed the checks (see ${join(outDir, "regeneration.json")})`);
  process.exit(1);
}
console.log(`regenerate: all ${rows.length} recordings passed the checks`);
