#!/usr/bin/env node
// Regenerates the escher-ts tasks and the synthesized code from every recorded Kanon request
// with this checkout's native path (examples/run_payload), and compares them with the saved
// records. The native path uses the adapter defaults (maxCost=20, timeoutMs=2000), as the
// server did when the requests were recorded.
//
// Usage (from the repository root, after building escher-ts):
//   node scripts/evaluation/regenerate.mjs <outDir>
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const outDir = process.argv[2] ?? "target/evaluation";
const runs = "docs/evaluation_cases/reruns";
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

execFileSync("cargo", ["build", "--locked", "--quiet", "--example", "run_payload"], { stdio: "inherit" });
const env = { ...process.env };
for (const k of ["ESCHER_TS_MAX_COST", "ESCHER_TS_TIMEOUT_MS", "ESCHER_TS_SEARCH_SIZE_FACTOR"]) delete env[k];

const rows = [];
for (const [name, dir] of Object.entries(recordings)) {
  const caseOut = join(outDir, "regenerated", name);
  mkdirSync(caseOut, { recursive: true });
  const stdout = execFileSync("target/debug/examples/run_payload", [join(dir, "raw_request.json")], { env, maxBuffer: 64 << 20 }).toString();
  writeFileSync(join(caseOut, "run_payload_output.txt"), stdout);
  const at = stdout.search(/^HTTP \d+/m);
  const status = stdout.slice(at, stdout.indexOf("\n", at)).trim();
  const response = JSON.parse(stdout.slice(stdout.indexOf("\n", at) + 1));
  writeFileSync(join(caseOut, "response.json"), JSON.stringify(response, null, 2) + "\n");
  const taskPath = /target\/escher\/ts\/[^\s"']+\.json/.exec(response.list_environment_info ?? "")?.[0];
  if (taskPath) copyFileSync(taskPath, join(caseOut, "tasks.json"));
  const saved = JSON.parse(readFileSync(join(dir, "response.json"), "utf8"));
  const savedTask = readFileSync(join(dir, "mold_escher_tasks.json"));
  const task = taskPath ? readFileSync(taskPath) : null;
  const terms = (r) => (r.escher_results ?? []).map((e) => (e.success ? e.rendered.split("=\n")[1].trim() : null));
  rows.push({
    recording: dir,
    http: status,
    validation: response.validation,
    demonstrations: JSON.parse(readFileSync(join(dir, "raw_request.json"), "utf8")).method_calls.length,
    task_file_nonempty: !!task && task.length > 0,
    task_byte_identical_to_record: !!task && task.equals(savedTask),
    helper_terms: terms(response),
    helper_terms_equal_record: JSON.stringify(terms(response)) === JSON.stringify(terms(saved)),
    helper_code_equal_record: JSON.stringify(response.code) === JSON.stringify(saved.code),
    composed_method_equal_record: response.composed_method_code === saved.composed_method_code,
  });
  console.log(name.padEnd(20), status, response.validation?.status, "task", rows.at(-1).task_byte_identical_to_record ? "same" : "DIFFERS",
    "code", rows.at(-1).helper_code_equal_record && rows.at(-1).composed_method_equal_record ? "same" : "DIFFERS");
}
// insert's first recording on 2026-10-14 (constructor sets val = 0) was rejected before synthesis
// at b42d9ca; the recorded response is that rejection, so only the outcome is compared.
{
  const dir = `${runs}/2026-10-14-fresh-recording/insert_general/attempt1_constructor_val0`;
  const stdout = execFileSync("target/debug/examples/run_payload", [join(dir, "raw_request.json")], { env, maxBuffer: 64 << 20 }).toString();
  const caseOut = join(outDir, "regenerated", "insert_attempt1_constructor_val0");
  mkdirSync(caseOut, { recursive: true });
  writeFileSync(join(caseOut, "run_payload_output.txt"), stdout);
  const at = stdout.search(/^HTTP \d+/m);
  const response = JSON.parse(stdout.slice(stdout.indexOf("\n", at) + 1));
  rows.push({
    recording: dir,
    recorded_outcome: readFileSync(join(dir, "http_status.txt"), "utf8").trim(),
    http: stdout.slice(at, stdout.indexOf("\n", at)).trim(),
    validation: response.validation,
    helper_terms: (response.escher_results ?? []).map((e) => (e.success ? e.rendered.split("=\n")[1].trim() : null)),
    note: "The recorded rejection was a defect of b42d9ca (addEdge over an unwritten new C() default); the outcome is expected to differ.",
  });
  console.log("insert attempt1".padEnd(20), rows.at(-1).http, response.validation?.status, "(recorded:", rows.at(-1).recorded_outcome + ")");
}
writeFileSync(join(outDir, "regeneration.json"), JSON.stringify(rows, null, 2) + "\n");
