# Provenance of the evaluation records

The records under this directory, except `README.md`, this file, `IMPORTED_FROM_REFSYN.sha256` and `reruns/2026-10-15-mold-35e25af/`, were copied unchanged from RefSyn (https://github.com/ta-yoshi02/RefSyn) commit `86872f9f868dd30e8e60b1d2d690fa63b696170a`. Every copied file keeps its path relative to `docs/evaluation_cases/` in that commit.

- `IMPORTED_FROM_REFSYN.sha256` lists the sha256 of each copied file (`shasum -a 256 -c IMPORTED_FROM_REFSYN.sha256` from this directory). Each equals the file at the same path in `86872f9`. For the four `reruns/` directories, the hashes also equal the entries of the directory's original `SHA256SUMS` (92, 79, 15 and 17 entries).
- The records are not edited. Their READMEs therefore still name files that were not copied (below), refer to the server, Kanon and receiver started for the recording, and mention RefSyn pull-request numbers; the revisions they name by SHA identify the code.
- `reruns/2026-10-15-mold-35e25af/` is new: it was produced in MOLD by `scripts/evaluation/reproduce.sh` (see [MOLD revisions](#mold-revisions)).
- `summary.md` in `reruns/2026-10-15-fixed-494d6d4/remeasure/` and in `reruns/2026-10-15-mold-35e25af/measurements/` links to `../conditions.md`, which does not exist there; the conditions file is `reruns/2026-10-14-fresh-recording/conditions.md`.

## What was copied

| Path | Content |
| --- | --- |
| `<case>/mold_payload.json`, `<case>/target_program.js` (5 cases) | saved requests of the earlier recordings and their target programs; inputs of `tests/whole_method_validation_tests.rs` |
| `<case>/baseline_fixed_id_task.json` (5 cases) | inputs of `scripts/prepare_nonseparated_general_baseline.mjs` |
| `nonseparated_general_components/` | all files: the baseline tasks, the witness check and the 2026-08-01 results |
| `reruns/2026-10-14-fresh-recording/` | five main recordings, conditions, problem-equality check and its negative test, stage summary, main measurement (`measurements/`), insert's rejected first attempt |
| `reruns/2026-10-15-fixed-494d6d4/` | re-measurement at `494d6d4` (`remeasure/`), four renamed recordings, term comparison, stage summary |
| `reruns/2026-10-15-rotate-right-494d6d4/`, `reruns/2026-10-15-rotate-right-4demos-494d6d4/` | the right-rotation recordings, re-run checks (`check_rotate.mjs`) and term diagnosis |

Per recording: `README.md` (where present), `source_before.js`, `source_before_editor.js` (where present), `raw_request.json`, `operations.json`, `typed_precall_state.json`, `mold_escher_tasks.json`, `response.json`, `http_status.txt`, `source_after.js`, `kanon_rerun_markers.json`, `node_rerun_result.json`, `provenance.txt`, `transcription_check/result.json`.

## What was not copied, and why

| Not copied (count) | Reason |
| --- | --- |
| `logs/` of each run (24 files: server, Kanon and receiver logs, server start record, receiver script, one request from another client) | raw logs of the recording sessions; the request, response, operations and tasks they contained are kept per recording |
| `<case>/server_output.txt`, `server_log_lines_before.txt` (23) | excerpts of and offsets into the server log; the same response, terms and code are in `response.json` |
| `<case>/synthesize_clicked_at_utc.txt` (12) | wall-clock time of the click |
| `<case>/transcription_check/replay_response.json`, `replay_task.json` (22) | replay outputs; `transcription_check/result.json` records that they matched (the task byte-identical to `mold_escher_tasks.json`) |
| `finalize_case.mjs`, `collect_provenance.sh` (8) | tools of the recording session that read the excluded server log, post to the local server or hash the recording machine's files; their outputs (`raw_request.json`, `operations.json`, `typed_precall_state.json`, `node_rerun_result.json`, `provenance.txt`) are kept, and `scripts/evaluation/regenerate.mjs` regenerates the tasks and code from `raw_request.json` |
| `2026-10-14-fresh-recording/<case>/equivalence_with_old_payload.json`, `compare_with_old_payloads.mjs` (6) | a weaker comparison (reachable values only) that the recording's README marks as superseded by `check_baseline_spec.mjs` |
| `2026-10-14-fresh-recording/measurements/preliminary/` (34) | two preliminary runs that checked the measuring tools; `conditions.md` describes them and states they are not results |
| `2026-10-15-fixed-494d6d4/remeasure/<case>/run_payload_output.txt` (5) | terminal output of `run_payload`; the tasks it produced (`tasks_494d6d4.json`) are kept and `regenerate.mjs` produces the same output in MOLD |
| `SHA256SUMS` (4) | replaced by `IMPORTED_FROM_REFSYN.sha256` because not every listed file was copied |
| Other directories of `docs/evaluation_cases/` in RefSyn (earlier per-case results, older reruns, debug runs) and the rest of `docs/` (worklists, audits, drafts, archives) | earlier implementations or internal working notes; the current results are in the copied directories |

## MOLD revisions

- `35e25af`, named by `reruns/2026-10-15-mold-35e25af/` and by the local UI check in [README.md](README.md#local-ui-check-of-this-version), belongs to an earlier history of this repository that was later rewritten; it is not on `main`. On `main`, `2dd101c` has the identical tree.
- The rerun was made from a clean `git archive` of the commit in that earlier history that added `reruns/2026-10-15-mold-35e25af/`. On `main`, `42769d4` adds the same directory, and its code and evaluation scripts equal those used for the rerun.
- `a8264b4` later changed `scripts/evaluation/regenerate.mjs`, `compare_measurement.mjs` and `reproduce.sh` so that a failed check ends the run with a non-zero status. Since then both files have a top-level `passed` and a `problems` list in each row; the saved `regeneration.json` and `measurements/comparison.json` are plain lists of rows without them.
- `src/` and `runtime/` are unchanged from `35e25af` to `438894e`.
