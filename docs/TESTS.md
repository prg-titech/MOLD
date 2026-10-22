# Test index

An index of the existing checks, taken over from RefSyn `86872f9` with the code; the operation-order, randomized, recorded-stage and reference-comparison tests come from RefSyn `a21e42c`. It says what each suite checks; it is not a specification of the paper or a test report. Passing these tests shows agreement on the listed demonstrations and inputs only, not correctness on inputs that were not tried. Commands are in the [README](../README.md#テスト).

## Setup notes

- Tests that run escher-ts (Rust integration tests, runtime tests, web tests) need a built `external/escher-ts` (`pnpm install --frozen-lockfile && pnpm build` there, with pnpm 10.30.1).
- `web/` tests load vitest's config from `external/escher-ts/node_modules`, run escher-ts from `external/escher-ts/dist`, and import the WebAssembly package from `web/pkg`, which is generated (`node web/scripts/build-wasm.mjs`, wasm-bindgen-cli 0.2.114) and not committed. `npm test --prefix web` does not rebuild it; `npm run test:rebuild --prefix web` does.
- Kanon's jest setup requires escodegen's own dependencies: `npm install --ignore-scripts --prefix Kanon/external/escodegen`.
- Node.js 22 is what the Pages workflow uses. The web dependencies declare support from 20.19; that is not run.

## Paper pipeline (`tests/paper_pipeline_tests.rs`)

Uses the paper's three `insert` demonstrations as the fixture (`tests/data/paper_insert.json`).

- Reading keeps null, undefined and absent fields apart, and rejects unknown references, missing typed state and old snapshot versions.
- Edits become writes in order, with duplicates; `deleteEdge` writes one shared null vertex; stale old targets, value-field deletes, `addEdge` over an edge, node deletion and other variables are rejected; creating a class whose `new C()` could not be captured fails.
- `addEdge` also replaces a `new C()` default that a created object's field still holds before this demonstration writes it (Kanon shows created nodes without fields); a second `addEdge` while a written value remains, and `addEdge` on a pre-call object's value, are still rejected, and creation and write history do not carry over between demonstrations. The default stays in the hole inputs. The PBE encoding derives field kinds from the pre-call objects and the `new C()` state, not from written values, so a default it cannot represent (`""`) or one whose kind differs from the same field in the pre-call objects is accepted as an edit but rejected there.
- The correspondence maps the demonstrations as in the paper, ignores edge order, and is rejected when kind, class, field, direction or multiplicity differ, or null meets non-null.
- Among several isomorphisms, the first combination whose hole examples never give one input two outputs is taken: reversing the edit order of two symmetric writes on the same pre-call state does not swap their sources (`edit_order_does_not_swap_symmetric_vertices_into_contradictory_examples`), demonstration 1 maps to itself, eight symmetric writers (8! isomorphisms) resolve at the first one (`the_first_consistent_correspondence_is_taken_however_many_others_exist`), and exhausting the 10,000-step search is reported apart from a contradiction in every combination (`running_out_of_search_steps_is_not_reported_as_a_contradiction`).
- The template has one creation, three hole bindings and three writes in the paper's order, the paper's hole outputs, and renders the seven-statement method.
- Hole inputs contain created objects with their constructor state and earlier holes, but no writes, no own result and no later holes.
- The native HTTP path synthesizes, validates and adopts `insert`; empty requests, mixed methods and non-isomorphic demonstrations produce no code; the core hands the browser one task and one hole check per hole.

## Operation order (`tests/operation_order_tests.rs`)

Demonstrations that make the same edits in another order, written as small `Cell` heaps. The expected correspondence, hole types and outputs, PBE inputs (receiver, pre-call heap, arguments, created objects, earlier holes, output) and the state after running the template are derived from the edits and compared by the objects and values each vertex stands for, not by vertex or hole numbers.

- Independent writes: two symmetric writes reversed, and every pair of orders of three writes to different fields (36 pairs).
- Creation order: `pushTwo(x, y)` with both creation orders times all 120 write orders.
- Order that matters: repeated writes to one field keep order and multiplicity; `set(a, b)` is synthesized and ends with `b` on new arguments; two demonstrations that give one input two results are aligned and every hole is synthesized, then the whole-method validation reproduces the first and fails on the second at `A.value` (checked exactly, so a refusal for another reason does not pass).
- Invalid reorderings (use before creation, stale old targets) are rejected by graph building.
- Different states: the lists A → B → C and P → Q → R get the same two symmetric writes, in the same or the reverse order. The two orders pair the cells differently (the receiver is not part of the correspondence); either pairing must reproduce both demonstrations. Details in [the module map](MODULE_TESTS.md).
  - Inputs: 30, every receiver that has a successor in 13 lists of length 2 to 6, including the two demonstrated states.
  - Compared: the methods adopted for the two orders, with each other, not with a reference.
  - Result: both finish and leave the same `value`, `next` and `other` in every existing cell.
  - Not checked: return values, and receivers without a successor.
- `run_template` runs the template in the test with each hole bound to its expected output; only `set` and the `point` comparison execute synthesized JavaScript.

## Randomized operation normalization (`tests/operation_graph_randomized_tests.rs`)

- Seeds 1–64 generate 48 edits each, including object/literal creation, repeated writes, reference deletion and return updates, starting with cycles, sharing, detached objects, null, undefined and absent fields. The operation kind follows a fixed schedule; targets, fields and values vary. A direct state model is compared with graph replay after every prefix (3,072 comparisons), plus 64 empty prefixes. This checks reading and normalization, without invoking PBE or executing generated JavaScript.
- Corrupting a recorded old target in each sequence must be rejected (64 cases).
- See [the Japanese verification guide](RANDOMIZED_TESTING.md) for the independent oracles, sequence comparisons, deliberate faults, reproducible commands and scope limits.

## Fields and names (`tests/fields_and_names_tests.rs`)

- A class without a constructor: updating existing objects needs no absent fields; a created object's absent pointer field is encoded as the error value (slot and heap), not null; a method that creates such an object and later writes a reference to it is synthesized, validated and adopted.
- A non-ASCII method name (`追加`) calls exactly the helpers it defines, and `hole_checks` use the same name.
- A field that is not an identifier (`data-value`) is written and read with bracket notation.
- Field heaps that collide with other inputs (`node` -> `nodeHeap`) are refused; fields whose accessors share a name (`next`, `Next` -> `hasNext`) produce no code.
- escher-ts' `tests/unit/components/user-friendly-json.test.ts` checks that undefined reference and integer slots read as the error value in `fOf` and `hasF`.

## Whole-method adoption

- `tests/whole_method_validation_tests.rs` checks native adoption and rejection through the handler, including the five saved evaluation cases (`docs/evaluation_cases/<case>/mold_payload.json`, older payloads given typed pre-states built from their recorded `precondGraph` and the class in `target_program.js`), and runs the adopted code on inputs that were never demonstrated. Each of the five `adopted_*_matches_the_reference_on_unseen_inputs` tests synthesizes its method afresh, then `tests/js/list-method-differential.cjs` compares it with the independent method in that case's `target_program.js`, using identical initial states and arguments:

  | Method | Compared calls |
  | --- | ---: |
  | `setAt` | 5,160 |
  | `insert` | 5,160 |
  | `append` | 531 |
  | `prepend` | 531 |
  | `popBack` | 72 |

  Receiver-list lengths are 1, 2, 3, 5, 8, 16 and 32 (`popBack`: 2 and above). Values are distinct positive integers, zeros, repeated mixed-sign integers, or pseudorandom integers with a fixed seed. Assigned/inserted values vary independently over -10001, -1, 0, 1, 10007 and the list's endpoint values, deduplicated. Every valid index is checked for `setAt` and `insert`; `insert` means insertion **after** that index, including the tail. Empty receivers, invalid indices and singleton `popBack` are outside this suite's domain.

  Each input is tested at the head, with a shared suffix and detached objects, and with a receiver inside a larger list. The shared layout also reverses the allocation order of the list nodes. The comparison retains IDs for all existing objects (including removed/detached nodes), tracks constructor allocations including unreachable ones, and compares every own field, property presence/attributes, references and aliases, class, and return value/identity. It does not monitor ambient globals/prototypes or exercise Kanon's capture/editor UI. Existing small follow-up checks, including sequential calls, are retained. These finite input checks are not a proof on all lists or all integers.

  Run just these five tests with `cargo test --locked --test whole_method_validation_tests matches_the_reference_on_unseen_inputs`; add `-- --nocapture` to see the per-method comparison counts alongside the synthesis diagnostics.
- `adopted_methods_match_the_reference_after_each_seeded_random_call` freshly synthesizes the five methods and mixes them in 288 persistent-state sequences of 50 calls (14,400 calls). Every call is compared, using seeds 1–24, initial lengths 1, 2, 8 and 32, and the three layouts above. Receivers and valid arguments change with the current reference state. Returned heads from `prepend` at offset zero become the next root receiver; original aliases and all allocated objects remain observable.
- `reference_comparator_accepts_correct_methods_and_rejects_faulty_candidates` runs `node --test tests/js/list-method-differential.test.cjs` as part of `cargo test`. Its 15 Node tests include correct controls and nine deliberately faulty candidates, including a candidate that only corrupts the second `setAt` call. Each rejection must exit with status 1 and an `AssertionError`, so a syntax error or a failed process start does not count; seven of the faulty candidates must fail a `deepStrictEqual` comparison, the missing method must fail the check that the candidate defines it, and the second-`setAt` candidate must report its seed and call history.
- `node --test runtime/whole-method-validation.test.mjs` checks the demonstrated heap (values, presence, identity, allocations by structure), return values, helper results against their output examples, side effects on globals, built-in and class prototypes and statics, rejection of incorrect candidates, unavailable inputs, repeated-write replay and timeout, and the same `addEdge` rule for a created object's unwritten `new C()` defaults.
- `npm test --prefix web` checks browser adoption, translation failure, Worker startup and run timeouts, and reply nonces, and validates a response typed as `SynthesisResponse` with `hole_checks`.
- Kanon's `src/js/test/testize-whole-method-validation.test.js` checks typed capture including `new C()` states, the reflection of a MOLD state into Kanon (null writes keep properties and aliases, created objects run their constructor, unsupported edits and uncaptured or throwing constructors leave the heap untouched and mark the demonstration as unsynthesizable), delivery of the payload to the validator in `scripts/validate_method.mjs`, editor mutation guards, application of exactly the validated change and re-execution of the applied class.

## Recorded requests by stage (`tests/recorded_stage_tests.rs`)

- Reads every directory of `tests/recordings/` (a request recorded from Kanon, the values expected of `read`, `graphs`, `template`, `problems`, `validation` and `comparison`, and an optional reference); a new directory is a new case. See [the module map](MODULE_TESTS.md) and `tests/recordings/README.md`.
- On Kanon's recording of the paper's insert, the stages give the paper's arguments, write lists, vertices of two graphs, correspondence, hole outputs and PBE expected outputs; PBE inputs are left to `paper_pipeline_tests`. Unmet values are reported with their paths; a rejected recording stops at that stage without synthesis, and a directory missing a required file fails the test.
- The 2026-10-14 recordings of insert, setAt, append, prepend and popBack are adopted and agree with their references on 15, 15, 15, 15 and 12 inputs. The four-demonstration rotateRight recording passes validation and differs from a right rotation on 8 of 12 inputs (six trees, each with the receiver as the root and as a left child). The README of that recording (`evaluation_cases/reruns/2026-10-15-rotate-right-4demos-494d6d4/`) tried four of these trees with the receiver as the root and found three differing; the test gives the same results on them and adds the other inputs. Passing means these expected differences were found again, not that a right rotation was synthesized.
- `node --test tests/js/compare-with-reference.test.mjs` checks that `scripts/compare_with_reference.mjs` accepts an equivalent method that creates objects in another order, rejects seven faulty ones, stops a call that does not finish (2 s) as a mismatch and treats a reference that does not finish as an error. The whole comparison process is stopped after 120 s; that path is tested with a 1 s limit. Only states Kanon's `captureValidationState` can record are compared (instances of the classes with ordinary string-keyed data fields holding undefined, null, strings, booleans, finite numbers other than -0 or such instances), and objects must stay extensible. The conditions apply to the input and to every object observed after the call, detached ones included; a state outside them is an error or a mismatch, never agreement. `recorded_stage_tests` runs this file as part of `cargo test`.

## Translation and values

- `web/src/lib/binding-conditions.test.ts` builds tasks with the WebAssembly core for the paper insert and Boolean fixtures, evaluates each returned expression with escher-ts (keeping Int, Bool and Ref apart) and catches writes to reachable inputs with Proxies. Component cases compare translated outcomes with escher-ts on list inputs and check the expected outcomes on rings. These finite checks do not prove purity on unobserved inputs.
- `node --test runtime/refsyn-escher-adapter*.test.mjs` checks operator precedence, the heap selected by `loadInt`, parameter names, and agreement between escher-ts evaluation and translated JavaScript, including failures on null, undefined, absent fields and cyclic traversals, and Boolean field reads.
- Boolean fields, arguments and holes: `tests/boolean_values_tests.rs` checks the encoding and native adoption with independent execution, `web/src/lib/booleans.test.ts` checks the same fixtures (`tests/data/booleans/`) through WebAssembly, and `runtime/whole-method-validation.test.mjs` checks that values sharing a label but not a type (`true`, `"true"`, `1`) are rejected.
- `src/escher_bridge.rs` unit tests cover the escher-ts process memory setting.

## Kanon

`npx jest --testPathIgnorePatterns external testize-argument-overlay` in `Kanon/` runs the instrumentation, capture, reflection and graph-matching tests. Tests that the upstream source turns off are skipped: two `xtest`s and the two tests inside `xdescribe('print transformed')` in `instrumentation.test.js` (4 skipped in the GitHub Actions run of `438894e`). `testize-argument-overlay.test.js` is left out because the overlay helpers it tests were never committed upstream.

## Not covered by automated tests

- Recording demonstrations through Kanon's user interface and the browser bundle built by `npm run build-pages`. The Pages workflow checks the bundle in Node (`verify-refsyn-browser`); a check through the user interface is recorded in [the evaluation README](evaluation_cases/README.md#local-ui-check-of-this-version).
- Behaviour on inputs outside the demonstrations, beyond the few inputs named above.
