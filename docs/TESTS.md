# Test index

An index of the existing checks, taken over from RefSyn `86872f9` with the code. It says what each suite checks; it is not a specification of the paper or a test report. Passing these tests shows agreement on the listed demonstrations and inputs only, not correctness on inputs that were not tried. Commands are in the [README](../README.md#4-tests).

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

## Fields and names (`tests/fields_and_names_tests.rs`)

- A class without a constructor: updating existing objects needs no absent fields; a created object's absent pointer field is encoded as the error value (slot and heap), not null; a method that creates such an object and later writes a reference to it is synthesized, validated and adopted.
- A non-ASCII method name (`追加`) calls exactly the helpers it defines, and `hole_checks` use the same name.
- A field that is not an identifier (`data-value`) is written and read with bracket notation.
- Field heaps that collide with other inputs (`node` -> `nodeHeap`) are refused; fields whose accessors share a name (`next`, `Next` -> `hasNext`) produce no code.
- escher-ts' `tests/unit/components/user-friendly-json.test.ts` checks that undefined reference and integer slots read as the error value in `fOf` and `hasF`.

## Whole-method adoption

- `tests/whole_method_validation_tests.rs` checks native adoption and rejection through HTTP, including the five saved evaluation cases (`docs/evaluation_cases/<case>/mold_payload.json`, older payloads given typed pre-states built from their recorded `precondGraph` and the class in `target_program.js`), and runs the adopted code on inputs that were never demonstrated.
- `node --test runtime/whole-method-validation.test.mjs` checks the demonstrated heap (values, presence, identity, allocations by structure), return values, helper results against their output examples, side effects on globals, built-in and class prototypes and statics, rejection of incorrect candidates, unavailable inputs, repeated-write replay and timeout, and the same `addEdge` rule for a created object's unwritten `new C()` defaults.
- `npm test --prefix web` checks browser adoption, translation failure, Worker startup and run timeouts, and reply nonces, and validates a response typed as `SynthesisResponse` with `hole_checks`.
- Kanon's `src/js/test/testize-whole-method-validation.test.js` checks typed capture including `new C()` states, the reflection of a MOLD state into Kanon (null writes keep properties and aliases, created objects run their constructor, unsupported edits and uncaptured or throwing constructors leave the heap untouched and mark the demonstration as unsynthesizable), delivery of the payload to the validator in `scripts/validate_method.mjs`, editor mutation guards, application of exactly the validated change and re-execution of the applied class.

## Translation and values

- `web/src/lib/binding-conditions.test.ts` builds tasks with the WebAssembly core for the paper insert and Boolean fixtures, evaluates each returned expression with escher-ts (keeping Int, Bool and Ref apart) and catches writes to reachable inputs with Proxies. Component cases compare translated outcomes with escher-ts on list inputs and check the expected outcomes on rings. These finite checks do not prove purity on unobserved inputs.
- `node --test runtime/refsyn-escher-adapter*.test.mjs` checks operator precedence, the heap selected by `loadInt`, parameter names, and agreement between escher-ts evaluation and translated JavaScript, including failures on null, undefined, absent fields and cyclic traversals, and Boolean field reads.
- Boolean fields, arguments and holes: `tests/boolean_values_tests.rs` checks the encoding and native adoption with independent execution, `web/src/lib/booleans.test.ts` checks the same fixtures (`tests/data/booleans/`) through WebAssembly, and `runtime/whole-method-validation.test.mjs` checks that values sharing a label but not a type (`true`, `"true"`, `1`) are rejected.
- `src/escher_bridge.rs` unit tests cover the escher-ts process memory setting.

## Kanon

`npx jest --testPathIgnorePatterns external testize-argument-overlay` in `Kanon/` runs the instrumentation, capture, reflection and graph-matching tests. Tests marked `xtest` in the upstream source are skipped (4 in the run recorded for this version). `testize-argument-overlay.test.js` is left out because the overlay helpers it tests were never committed upstream.

## Not covered by automated tests

- Recording demonstrations through Kanon's user interface and the browser bundle built by `npm run build-pages`. The Pages workflow checks the bundle in Node (`verify-refsyn-browser`); a check through the user interface is recorded in [the evaluation README](evaluation_cases/README.md#local-ui-check-of-this-version).
- Behaviour on inputs outside the demonstrations, beyond the few inputs named above.
