# MOLD

MOLD synthesizes updates to mutable data structures from edits to visualized object graphs. A user demonstrates a method call by editing the object graph in Kanon; MOLD derives an assignment sequence with expression holes from the demonstrations and fills each hole with escher-ts, a programming-by-example synthesizer.

This repository holds the implementation version fixed for MOLD: the Rust core and runtime ported from RefSyn commit [`86872f9`](https://github.com/ta-yoshi02/RefSyn/commit/86872f9f868dd30e8e60b1d2d690fa63b696170a), with Kanon `60fa5c8` and escher-ts `4e7c4bc` bundled as source. It is a fixed version for review and reproduction, not a claim that the known limitations below are resolved.

Contents:

1. [Using the browser demo](#1-using-the-browser-demo)
2. [How it works and where the code is](#2-how-it-works-and-where-the-code-is)
3. [Tools and build](#3-tools-and-build)
4. [Tests](#4-tests)
5. [Evaluation](#5-evaluation)
6. [Scope and known limitations](#6-scope-and-known-limitations)

## 1. Using the browser demo

Open https://prg-titech.github.io/MOLD/ . Synthesis runs in the browser (WebAssembly, Web Workers and escher-ts); no server is needed.

1. Write a class and the calls to demonstrate in the editor, for example:

   ```js
   class Node {
       constructor() { this.val = 0; this.next = null; }
       insert(i, arg) {}
   }
   let lst = new Node(); lst.val = 39;
   lst.next = new Node(); lst.next.val = 27;
   lst.next.next = new Node(); lst.next.next.val = 53;
   lst.insert(0, 89);
   lst.insert(2, 46);
   lst.insert(1, 71);
   ```

2. Hover over the parentheses of a call and click **set test**. A window shows the object graph before the call.
3. Click **Edit** in that window and demonstrate the call's effect with vis' toolbar: **Add Node** (a new object, or a literal value with "Literal" checked), **Add Edge** (drag from one node to another and give the field name), and **Edit Edge** (select an edge and drag its end to a new target). An edge from `def var` named `return` demonstrates the return value. Click **accept**.
4. Demonstrate each call of the same method, then click **Synthesize**.

Before the generated method is put into the editor, it is run from every demonstrated pre-call state and must reproduce each demonstration (whole-method validation). If any hole is not synthesized, translation fails, or validation does not pass, nothing is written to the editor; the browser console shows the validation result. After the edit, Kanon re-runs the program and marks each demonstrated call green or red.

The demo searches each hole with `maxCost=20` and `timeoutMs=2000` (`Kanon/src/refsyn-runtime/browser-runner.js`). These are not the evaluation's limits (section 5). The validator runs in a Worker started from the synthesis Worker, so the browser must support nested dedicated Workers; it was checked in Chrome 155. In an embedded browser where nested Workers did not start, every synthesis was reported as not validated and nothing was applied.

## 2. How it works and where the code is

```text
Kanon (typed pre-call state, new C() state, recorded edits)
  -> src/demonstration.rs   read the recording (ids as Kanon recorded them)
  -> src/operation_graph.rs normalize edits into MOLD writes (deleteEdge writes one shared null vertex)
  -> src/alignment.rs       whole-graph isomorphism from demonstration 1 to each other demonstration
  -> src/template.rs        template with holes: all creations, hole bindings, writes, return
  -> src/pbe_problem.rs     one escher-ts task per hole (pre-call state, created objects, earlier holes)
  -> escher-ts              a term per hole -> runtime/refsyn-escher-adapter.mjs translates it to a JS helper
  -> whole-method validation (runtime/whole-method-validation.mjs)
  -> Kanon                  only a validated method is applied to the source
```

| Module | Input -> output | Rejects |
| --- | --- | --- |
| `demonstration` | request (`validation.version = 3`) -> classes with their `new C()` state, per-demonstration heaps, arguments and edits | missing typed state; unknown ids, classes or references; unsupported edits |
| `operation_graph` | demonstration -> vertex declarations, writes, return vertex | an edit whose recorded old target disagrees with the replayed state; `deleteEdge` on a value field; `addEdge` on a field that already has an edge, except a field of an object created in this demonstration that still holds its unwritten `new C()` default; creating a class whose `new C()` could not be captured |
| `alignment` | operation graphs -> one vertex bijection per demonstration | no isomorphism (kind, class, existing or created, edge direction, field or multiplicity not preserved); every candidate contradictory; search limit reached |
| `template` | graphs and bijections -> creations, holes (type and per-demonstration output), writes, return | - |
| `pbe_problem` | recording and template -> one escher-ts task per hole, `hole_checks` | strings, non-integer numbers, several classes, fields mixing kinds; undefined and absent fields are encoded as the error value |

Entry points: `src/lib.rs` defines `synthesize_core` (no I/O), the native HTTP path `handle_synthesis` (writes task JSON to `target/escher/ts/`, runs escher-ts through `scripts/run_escher.js`, validates through `scripts/validate_method.mjs`) and the WebAssembly binding used by the browser. `src/main.rs` starts the native server at `http://127.0.0.1:3030/synthesize`; `examples/run_payload.rs` runs one saved request through the same path.

Other directories:

- `runtime/`: escher-ts adapter and term-to-JavaScript translation, whole-method validator and its Worker client.
- `web/`: WebAssembly build script (`web/scripts/build-wasm.mjs`) and vitest tests of the browser path. `web/index.html` is a development page, not the public demo.
- `Kanon/`: the graph editor and the public demo page; `Kanon/src/refsyn-runtime/` bundles the browser runtime.
- `external/escher-ts/`: the synthesis backend source.
- `tests/`, `docs/evaluation_cases/`: tests, fixtures and evaluation records.

The crate, the WebAssembly binding and some identifiers keep the internal name `refsyn`.

## 3. Tools and build

Versions used by the Pages workflow and for the checks recorded in this repository:

| Tool | Version |
| --- | --- |
| Node.js | 22 (checked with 22.17.0) |
| pnpm | 10.30.1 (escher-ts `packageManager`) |
| Rust | stable with the `wasm32-unknown-unknown` target, `rustfmt` and `clippy` (checked with 1.93.0) |
| wasm-bindgen-cli | 0.2.114, equal to `wasm-bindgen` in `Cargo.lock` |

Dependencies come from crates.io and the npm registry. `Cargo.lock`, `external/escher-ts/pnpm-lock.yaml` and `web/package-lock.json` pin them; Kanon has no lockfile (as upstream), so `npm install` resolves its dependency ranges at build time.

From the repository root:

    pnpm --dir external/escher-ts install --frozen-lockfile
    pnpm --dir external/escher-ts build
    cargo test --locked
    node web/scripts/build-wasm.mjs
    npm --prefix Kanon install
    REFSYN_DIR="$PWD" npm --prefix Kanon run build-refsyn-runtime
    REFSYN_DIR="$PWD" npm --prefix Kanon run verify-refsyn-browser
    npm --prefix Kanon run build-pages
    python3 -m http.server 8000 --directory Kanon/dist

Open http://localhost:8000/ for the locally built demo. `verify-refsyn-browser` runs the WebAssembly core, escher-ts and the whole-method validator on `Kanon/json/refsyn-insert-request.json` in Node and fails unless validation passes for all three demonstrations. `.github/workflows/pages.yml` runs these steps and the tests below on every push to `main` and deploys `Kanon/dist` to GitHub Pages under `/MOLD/`.

## 4. Tests

After building escher-ts and the WebAssembly package as above:

    cargo fmt --check
    cargo clippy --all-targets --all-features -- -D warnings
    cargo test --locked
    node --test runtime/*.test.mjs
    npm --prefix web ci
    npm --prefix web test
    pnpm --dir external/escher-ts test:run
    npm install --ignore-scripts --prefix Kanon/external/escodegen
    (cd Kanon && npx jest --testPathIgnorePatterns external testize-argument-overlay)

`npm --prefix web test` uses whatever is in `web/pkg`; rebuild it with `node web/scripts/build-wasm.mjs` first. The Kanon jest run leaves out `testize-argument-overlay.test.js`, as upstream Kanon does, because the helpers it tests were never committed. [docs/TESTS.md](docs/TESTS.md) lists what each suite checks. Passing them shows agreement on the listed demonstrations and inputs, not correctness on other inputs.

## 5. Evaluation

[docs/evaluation_cases/README.md](docs/evaluation_cases/README.md) describes the cases (number of demonstrations and edits), the component sets, the search limits, the measured interval, the success criterion and the results, including the unsolved baseline cases and the failed right-rotation generalization. One command reruns it in this checkout:

    sh scripts/evaluation/reproduce.sh

The evaluation uses `maxCost=32` and `timeoutMs=15000` per task for both MOLD and the baseline, with 10 repetitions. The current paper text still gives a cost bound of 14 for MOLD; that text is to be revised, and until then these instructions do not reproduce the paper's stated MOLD configuration.

## 6. Scope and known limitations

Supported input:

- Demonstrations of one method of one class; all demonstrations must yield isomorphic operation graphs.
- Integer, Boolean and single-class reference values (including `null`). Strings, non-integer numbers and several classes are rejected. Kanon cannot enter Boolean arguments or Boolean literals in a demonstration.
- Classes whose `new C()` runs without arguments, does not throw, and sets only primitive, `null` or `undefined` data properties. That the constructor changes no other object or shared state is assumed, not checked.
- `null`, `undefined` and an absent field are kept apart; undefined and absent fields are encoded as the error value.

Correspondence between demonstrations: demonstration 1 maps to itself. For the others, isomorphisms are generated one at a time and the first combination is taken in which no hole receives two different outputs for the same encoded input. The whole search is limited to 10,000 steps; reaching the limit, every combination contradicting, and no isomorphism existing are reported as three different errors. Demonstrations whose inputs differ are not checked against each other, so a wrong correspondence between them is not detected. For example, two separate but equal lists, each demonstrated with the same two writes in opposite orders, gave a correspondence that followed the edit order; one hole could not be synthesized and nothing was applied. There is no way for the user to choose a correspondence.

Validation is limited to the demonstrations. Whole-method validation and Kanon's re-run check only the demonstrated calls. A synthesized method can be wrong on other inputs. In the right-rotation evaluation, all stages passed on every demonstration, yet the method differed from a right rotation on inputs that were not demonstrated (section "Right rotation" of the evaluation README).

Differences from the current paper text:

- The paper adds the evaluation results of earlier holes to the inputs of later holes; the implementation adds the earlier holes' output examples and builds every task before synthesis. They agree when each helper returns its output example on every demonstration, which validation checks for the demonstrations (`hole_checks`).
- The paper says one isomorphism is chosen without saying how; the rule above is the implementation's.
- Hole order follows the first appearance of each vertex in demonstration 1's edits, so it can differ from the order in the paper's example.
- The record consistency checks, the `new C()` conditions, the value types above, the return-value extension and whole-method validation are not described in the paper text.
- Evaluation conditions: see section 5 and the evaluation README.

Known Kanon issues, not fixed here: when Kanon falls back after a demonstration that re-points a `const` variable, the assignment stops the program instead of rejecting the demonstration; the argument-overlay tests fail (excluded from the test run).

## Attribution and reuse

No license has been selected for the MOLD source at this time. The included Kanon and escher-ts sources retain their own license terms; see `Kanon/LICENSE`, `external/escher-ts/package.json`, and `THIRD_PARTY_NOTICES.md`.

MOLD does not include the Escher-Scala implementation. The escher-ts README lists its research references.
