# Evaluation

This directory holds the evaluation of MOLD against a non-separated programming-by-example baseline, the recordings it is based on, and a right-rotation case that shows a limitation. Records copied from the development repository are unchanged; [SOURCES.md](SOURCES.md) lists what was copied, what was left out and why.

## Versions

Four versions are involved, and results are attributed to the one that produced them.

| Version | What was done with it |
| --- | --- |
| RefSyn `b42d9ca` | 2026-10-14: five main cases recorded in Kanon and measured (`reruns/2026-10-14-fresh-recording/`) |
| RefSyn `494d6d4` | 2026-10-15: the original measurement repeated (`reruns/2026-10-15-fixed-494d6d4/remeasure/`), four renamed recordings and two right-rotation recordings. The tasks it generated for the five cases were byte-identical to those of `b42d9ca`. The four-demonstration right rotation was recorded at `b293584`, which has the same code as `494d6d4` |
| RefSyn `86872f9` | the version ported to MOLD. Since `494d6d4` it changes only how the correspondence between demonstrations is chosen (`src/alignment.rs`, `src/pipeline.rs`, with tests in `tests/paper_pipeline_tests.rs`) and adds the evidence above |
| MOLD `35e25af` | this repository's port of `86872f9` (byte-identical `src/`, `runtime/`, `web/`, tests); on `main`, the same code is in `2dd101c` ([SOURCES.md](SOURCES.md#mold-revisions)). `reruns/2026-10-15-mold-35e25af/` holds the results of `scripts/evaluation/reproduce.sh` (scripts as of `42769d4`) run with it |

All four use Kanon `60fa5c8` (escodegen `0e8280a`) and escher-ts `4e7c4bc`.

## Cases

Each case is one Kanon recording: a program, the calls of one method, and per call the edits that demonstrate the call's effect. The five main cases use `class Node { constructor() { this.next = null; } ... }` with fields `val` and `next`.

| Case | Method | Demonstrations | Edits per demonstration | MOLD helper tasks |
| --- | --- | ---: | --- | ---: |
| `insert_general` | `insert(i, arg)`: insert `arg` after the `i`-th node | 3 | 5, 5, 5 | 3 |
| `append` | `append(x)` | 3 | 4, 4, 4 | 2 |
| `popBack` | `popBack()` | 2 | 1, 1 | 1 |
| `prepend` | `prepend(x)`, returning the new head | 2 | 5, 5 | 2 |
| `setAt` | `setAt(a, b)`: set the value of the `a`-th node | 3 | 2, 2, 2 | 2 |
| `insert_unrelated`, `append_unrelated` | as above with class `Cell`, fields `key`/`link` | 3 | as above | 3, 2 |
| `insert_swapped`, `append_swapped` | as above with the meanings of `val` and `next` swapped | 3 | as above | 3, 2 |
| `rotateRight` (3 demonstrations) | right rotation on a binary tree, returning the new root | 3 | 3, 3, 3 | 3 |
| `rotateRight` (4 demonstrations) | the same, with a fourth call | 4 | 3, 3, 3, 3 | 3 |

An edit is one recorded operation (`addNode`, `addEdge`, `editEdgeReference`, `deleteEdge`, or `addVariable` for the return value); adding a value node counts as one. The programs, calls and edits are in each recording's `source_before.js`, `operations.json` and `raw_request.json`.

## Compared approaches

**MOLD** synthesizes one helper per hole of the template derived from the edits. Each helper task gives escher-ts the pre-call heap, the arguments, the objects created by the method (in their `new C()` state) and the output examples of earlier holes, and asks for the hole's output in every demonstration.

**Non-separated baseline** (`nonseparated_general_components/`): one task per method asks escher-ts for the whole post-call heap (a pair of field heaps, and for `prepend` also the returned reference) from the pre-call heap and the arguments, without the edits. The tasks were built on 2026-08-01 from the earlier recordings (`<case>/baseline_fixed_id_task.json`, fields `f`/`g`) by `scripts/prepare_nonseparated_general_baseline.mjs`, which adds `storeAtRef` and `freshRefFromHeap`. Hand-written terms show that every baseline task is solvable within cost 32 (`witness_check.json`; the largest, `insert`, costs 32).

`reruns/2026-10-14-fresh-recording/check_baseline_spec.mjs` checks that the two approaches get the same problem: for every call of every case, the arguments, the whole pre-call object graph, the state after replaying the recorded edits, and `prepend`'s return value equal the baseline's examples under a one-to-one object mapping (`val`/`next` = `f`/`g`). All 13 calls match (`baseline_spec_check.json`); `check_baseline_spec_negative.sh` shows that the check rejects altered recordings.

### Components

The components escher-ts can use, as reported by escher-ts' own job preparation for each task:

| Tasks | Components |
| --- | --- |
| every MOLD helper of the list cases (22) | `isNull, equal, and, or, not, isZero, isNonNeg, zero, inc, dec, last_ptr, penultimateRef, nthNextRef, findByValueRef` (the 14 the backend lists in every task), `nextOf, hasNext, valOf, hasVal` (derived from the class's fields; `keyOf, hasKey, linkOf, hasLink` for `Cell`), `falseConst, trueConst, leInt, loadInt` (added by escher-ts) |
| MOLD helpers of `rotateRight` (24) | the 14, `leftOf, hasLeft, rightOf, hasRight, valOf, hasVal`, `falseConst, trueConst, leInt, loadInt` |
| baseline `<method>-fixed-env-pair` (30) | `new_Obj, Obj_f, Obj_g` (derived from the class), `isNull, equal, and, or, not, isZero, isNonNeg, zero, inc, dec, head, tail, cons, nil, concat, insert, length, nthNextRef, last_ptr, penultimateRef, pairHeap, storeAtRef, freshRefFromHeap` (the 23 the task lists), `falseConst, trueConst, leInt, loadInt` |
| baseline single-heap and return tasks (29) | as above without `pairHeap` |

## Measurement

Conditions (`reruns/2026-10-14-fresh-recording/conditions.md`, fixed before the main run):

- Search: AscendRec as configured in `runtime/refsyn-escher-adapter.mjs` (reduction rules on, forward-only off, `searchSizeFactor=3`).
- Limits: `maxCost=32` and `timeoutMs=15000` per task, for MOLD and the baseline alike.
- Tasks: MOLD, every helper task of the recording; baseline, `<method>-fixed-env-pair`, plus `prepend-fixed-returnRef` for `prepend`.
- Quantity: escher-ts backend processing without translation to JavaScript (JSON spec parsing, job preparation, synthesizer construction and AscendRec search), summed over every task the method needs within one repetition. Reported: median (min-max) over 10 repetitions. Rust planning, translation, whole-method validation and the Kanon edit are not included, so this is not the total running time of either approach.
- Success: a method counts as solved only if every one of its tasks was solved in all 10 repetitions; an unsolved repetition's time is the 15 s per-task limit.
- One Node process per side and method; repetition 1 includes JIT warm-up. The machine was not isolated.

These limits differ from the demo's (`maxCost=20`, `timeoutMs=2000`, used by the browser and by the native server that took the recordings). The renamed and right-rotation recordings were synthesized with the demo's limits; the measurement uses 32/15 s.

**Difference from the current paper text.** The paper's evaluation section still states a cost bound of 14 for MOLD and does not give the number of repetitions, the success criterion, the implementation revision or the measured interval. The measurements here used 32 for both approaches. The paper text is to be revised; until it is, these records do not reproduce the configuration the paper states for MOLD. At cost 14 the baseline's correct `append` and `insert` terms (costs 28 and 32) are out of reach even with the added components (`nonseparated_general_components/README.md`).

### Results recorded in the development repository

`b42d9ca` (2026-10-14) and `494d6d4` (2026-10-15), same tasks, same machine:

| Method | MOLD solved | MOLD median, b42d9ca / 494d6d4 | Baseline solved | Baseline median, b42d9ca / 494d6d4 |
| --- | ---: | --- | ---: | --- |
| insert | 10/10 | 17.10 ms / 6.81 ms | 0/10 | 15.00 s (limit) |
| append | 10/10 | 1.96 ms / 1.09 ms | 0/10 | 15.00 s (limit) |
| popBack | 10/10 | 1.24 ms / 0.84 ms | 10/10 | 5.82 s / 5.80 s |
| prepend | 10/10 | 0.93 ms / 0.41 ms | 10/10 | 0.248 s / 0.271 s |
| setAt | 10/10 | 4.89 ms / 4.14 ms | 10/10 | 2.76 s / 3.82 s |

Solved counts and found terms were identical in both runs; medians differed by up to a factor of 2.5 on the same tasks and machine. Full tables: `reruns/2026-10-14-fresh-recording/measurements/summary.md`, `reruns/2026-10-15-fixed-494d6d4/remeasure/summary.md`.

### Results of the rerun in MOLD

`reruns/2026-10-15-mold-35e25af/` (MOLD `35e25af`, same machine, not isolated). The MOLD tasks were regenerated from the recorded requests and are byte-identical to the recorded ones.

| Method | MOLD solved | MOLD median | Baseline solved | Baseline median |
| --- | ---: | --- | ---: | --- |
| insert | 10/10 | 7.98 ms | 0/10 | 15.00 s (limit) |
| append | 10/10 | 1.21 ms | 0/10 | 15.00 s (limit) |
| popBack | 10/10 | 0.91 ms | 10/10 | 5.69 s |
| prepend | 10/10 | 0.39 ms | 10/10 | 0.285 s |
| setAt | 10/10 | 3.34 ms | 10/10 | 2.84 s |

Solved counts and found terms equal both recorded runs (`comparison.json`); the times are a third sample, not a confirmation of the recorded times.

What the results support: on the same problems, with the same limits and search, every MOLD helper set was solved in all repetitions within milliseconds, while the non-separated baseline did not solve `insert` or `append` within 15 s and needed about 0.25-6 s for the other three. What they do not support: total running time, behaviour on inputs beyond the examples, results on an isolated machine, or anything beyond these five methods with 2-3 demonstrations each. Several baseline successes fit only the saved examples (for example `setAt` branches on the recorded indices); see `nonseparated_general_components/README.md`.

## End-to-end recordings

Each recording was made in the Kanon UI, sent to the native server, synthesized, validated, applied to the editor and re-run by Kanon; the applied code was also re-run in Node. One recording per case: these are counts, not rates.

| Recording | Synthesis | Validation | Applied | Kanon re-run | Record |
| --- | --- | --- | --- | --- | --- |
| insert, append, popBack, prepend, setAt (`b42d9ca`) | all helpers | passed, all demonstrations | yes | all calls passed | `reruns/2026-10-14-fresh-recording/stage_summary.json` |
| four renamed recordings (`494d6d4`) | all helpers | passed | yes | all calls passed | `reruns/2026-10-15-fixed-494d6d4/stage_summary.json` |
| rotateRight, 3 and 4 demonstrations (`494d6d4`) | 3/3 | passed 3/3, 4/4 | yes | 3/3, 4/4 | `reruns/2026-10-15-rotate-right*/README.md` |

The renamed recordings found the same terms as the originals after mapping the heaps (`compare_terms.json`): for these two methods, no stage depends on the names `Node`, `val`, `next` or on which name is the value field.

insert's first recording on 2026-10-14, with `constructor() { this.val = 0; this.next = null; }`, was rejected before synthesis at `b42d9ca` (HTTP 400, `addEdge` on a field that already has an edge; `reruns/2026-10-14-fresh-recording/insert_general/attempt1_constructor_val0/`). The implementation now accepts `addEdge` over an unwritten `new C()` default of an object created in the same demonstration; the same request passes with `86872f9` and MOLD (below).

## Right rotation: passed on the demonstrations, wrong outside them

`rotateRight` on a binary tree (`TreeNode` with `left`, `right`, `val`) tests a class with two pointer fields, two writes where the second needs a reference the first overwrites, and a return value. Template and components were not changed for it.

**Three demonstrations** (`reruns/2026-10-15-rotate-right-494d6d4/`): every stage passed, and the template kept both references the writes overwrite. The helper for `this.left.right` was synthesized as `last_ptr(leftOf(@thisRef, ...), @rightHeap)`, the end of the `right` chain from `this.left`. In all three demonstrations `this.left.right` had no right child, so the two coincide. On the input `50(30(20, 40(-, 45)), 70)`, which was not demonstrated, the method returns `30(20, 50(45, 70))` and loses node 40; a right rotation gives `30(20, 50(40(-, 45), 70))`.

**Four demonstrations** (`reruns/2026-10-15-rotate-right-4demos-494d6d4/`): a fourth call, in which `this.left.right` has a right child, ruled that term out. Every stage passed again (validation 4/4, Kanon re-run 4/4), and the helper became a conditional that equals `this.left.right` on the four demonstrations only. Results of the applied method on inputs that were not demonstrated (`rotateRight/node_rerun_result.json`, part B):

- Within the demonstrated condition (`this.left` and `this.left.right` non-null): it differs from a right rotation on three of four inputs, losing nodes or making `50.left` the same node as `30.left` (node 20 in `50(30(20(10, -), 40), 70)`).
- Outside it (`this.left.right` null, never demonstrated): on `50(30(20, -), 70)` it makes a cycle (`50.left` becomes 30 while `30.right` is 50). The demonstrations do not determine this input; it shows what the method does there and is a separate matter from the in-condition mismatches.

The intended term `rightOf(leftOf(@thisRef, ...), ...)` was expressible and satisfies all four examples (`diagnose_terms.json`), yet the search returned the conditional. By the paper's cost the intended term costs 7 and each part of the conditional at most 6; that AscendRec assembles the conditional from cheaper parts before reaching cost 7 is a hypothesis: the search was not traced.

Passing whole-method validation and Kanon's re-run does not establish correctness on inputs that were not demonstrated.

## Local UI check of this version

The Pages artifact was built from MOLD `35e25af` by the steps of the Pages workflow and served locally under `/MOLD/`, as on GitHub Pages. Demonstrations were recorded through the Kanon UI with mouse and keyboard input events sent through the Chrome DevTools Protocol (vis' toolbar: Add Node, Add Edge, Edit Edge; labels typed into the dialog), accepted, and synthesized with the **Synthesize** button; the browser runtime synthesized, validated and applied the code, and Kanon re-ran the program. The program text was put into the editor through Kanon's editor API. The code applied was then re-run independently in Node.

| Check | Demonstrations | Result |
| --- | --- | --- |
| Two writes in opposite orders on the same pre-call state: `a.link(); a.other = null; a.next.other = null; a.link();` on the list 39, 27, 53, writing `A.other = C` then `B.other = C`, and in the second call `B.other = C` then `A.other = C` | 2, with 2 edits each | helpers `@thisRef`, `last_ptr(@thisRef, @nextHeap)`, `penultimateRef(@thisRef, @nextHeap)`; validation passed 2/2; applied; both calls passed in Kanon; in Node both `other` fields refer to the same tail object |
| `insert` with `constructor() { this.val = 0; this.next = null; }`, the calls `insert(0, 89)`, `insert(2, 46)`, `insert(1, 71)` on 39, 27, 53; each demonstration adds a node, writes its `val` over the unwritten default 0, links it and re-points the predecessor (the third call re-points first) | 3, with 5 edits each | the request carried `new Node()` = `{val: 0, next: null}`; helpers `@arg`, `nthNextRef(..., inc(@i))`, `nthNextRef(..., @i)`; validation passed 3/3; applied; all three calls passed in Kanon; in Node the list became 39, 89, 71, 27, 46, 53 with three distinct new `Node` objects |

Also observed: with two separate but equal lists, each demonstrated with the same two writes in opposite orders, the correspondence followed the edit order, one helper was not synthesized, validation failed and nothing was applied. This is the known limitation for demonstrations whose inputs differ: their correspondence is not checked against each other, so a wrong one is not detected (see [the module map](../MODULE_TESTS.md), "対応の選択が操作順に依存する事例"). It is not a porting difference: the native path of RefSyn `86872f9` and of MOLD gives the same result for the saved request.

Browser: headless Google Chrome 155. In an embedded Chromium-based browser where Workers started from inside a Worker failed, the same steps recorded and synthesized correctly, but the validator Worker did not start, validation was reported as failed and nothing was applied.

## Reproducing

From the repository root, after building escher-ts ([build instructions](../../README.md#ローカルでの実行)):

    sh scripts/evaluation/reproduce.sh [outDir]

It writes to `target/evaluation` by default and takes about 7 minutes, almost all of it the baseline's 15 s timeouts. Steps:

1. `scripts/evaluation/regenerate.mjs`: builds `examples/run_payload` and runs every recorded `raw_request.json` through the native path with the demo's limits (as when recorded). It compares the generated task file with the recorded `mold_escher_tasks.json` (bytes) and the helper terms, helper code and composed method with the recorded `response.json`, and writes `regeneration.json`.
2. Measurement with `reruns/2026-10-15-fixed-494d6d4/remeasure/measure_method_level.mjs` on the regenerated MOLD tasks and the baseline tasks, then `summarize.mjs` and `scripts/evaluation/compare_measurement.mjs`, which compares solved counts and terms with both recorded runs and lists the medians. Equal times are not expected. Do not build or test while it runs. `REPS=1` gives a quick check of the tooling, not a result.
3. `check_baseline_spec.mjs` on the five recordings; its output must equal the recorded `baseline_spec_check.json`.
4. `check_rotate.mjs` on both recorded right-rotation methods and `diagnose_terms.mjs` on the regenerated four-demonstration task; outputs must equal the records.

The script stops with a non-zero status at the first step that fails or check that does not hold; `regeneration.json` and `measurements/comparison.json` record which check failed. The saved files in `reruns/2026-10-15-mold-35e25af/` were written by the scripts as of `42769d4`, which reported the comparisons without stopping on a failed check ([SOURCES.md](SOURCES.md#mold-revisions)). It ends with `Reproduction checks passed` only for the default 10 repetitions. With any other `REPS` the measurement is compared with `--tool-check` (solved fraction and terms) and the run ends with `Tool check passed ...; this is not a reproduction`. The exit-code tests of these scripts: `node --test scripts/evaluation/evaluation-scripts.test.mjs` (two of them run the real `run_payload` and need a built escher-ts).

To rebuild the baseline tasks from their inputs: `node scripts/prepare_nonseparated_general_baseline.mjs` (rewrites `nonseparated_general_components/tasks.json`, `decisive_tasks.json` and `witness_check.json`; in MOLD the first two came out byte-identical and the third differed only in `generated_at`). The 2026-08-01 runs of that directory (command in its README; 3 repetitions) cannot be repeated with the current `scripts/measure_escher_tasks.mjs`. It runs each task through `runtime/refsyn-escher-adapter.mjs`, which translates every term found into JavaScript and needs `refsynMeta`, absent from the baseline tasks. Run once with that command's limits, the 13 tasks solved on 2026-08-01 fail at this translation (`refsynMeta is required`), and the other 3 are not solved, as on 2026-08-01. The baseline results above were measured by `measure_method_level.mjs`, which `reproduce.sh` runs.

The Kanon recordings themselves are not replayed by these scripts: they were made by hand in the UI with the native server; each recording's README describes how.
