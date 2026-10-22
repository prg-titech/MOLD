# Recordings checked by `cargo test`

Each directory is one request recorded from Kanon and what `tests/recorded_stage_tests.rs`
expects of it; adding a directory adds a case without code. A directory that lacks a required
file fails the test instead of being skipped.

- `request.json`: the request Kanon sent (copied from `docs/evaluation_cases/reruns/`).
- `expected.json`: values the stages must give, by key: `read`, `graphs`, `template`,
  `problems` (results before synthesis), `validation` (whole-method validation) and
  `comparison` (agreement with the reference). A key that is left out is not checked. Every
  value given must appear at the same path; objects may have more keys, arrays must match in
  length. A stage that fails gives `{"error": ...}`; the later stages, synthesis included, are
  not run.
- `reference.mjs` (optional): the reference implementation and inputs for
  `scripts/compare_with_reference.mjs`; required when `comparison` is expected.

`insert` expects some of the paper's intermediate results (A..C are main-new1..3, D is
__temp1): the arguments, every write list, the vertices of the first and third graphs, the
correspondence, each hole's outputs and the outputs each PBE task is checked against. The
inputs of the PBE tasks are not given here; `paper_pipeline_tests` checks them on its fixture.
The other cases give only validation and comparison.

`rotateRight` passes validation and is expected to differ from a right rotation on 8 of 12
inputs (six trees, each with the receiver as the root and as a left child). Four of the trees
are the in-condition inputs of `docs/evaluation_cases/reruns/2026-10-15-rotate-right-4demos-494d6d4`,
which tried them with the receiver as the root only; they agree or differ here as they did
there (three differ). The other two trees are new here, and one of them also differs. Its
passing means that these expected differences were found again, not that a right rotation was
synthesized.

The `request.json` files are copies of `raw_request.json` from
`docs/evaluation_cases/reruns/2026-10-14-fresh-recording/` (`insert` from `insert_general/`,
and `setAt`, `append`, `prepend`, `popBack`) and from
`docs/evaluation_cases/reruns/2026-10-15-rotate-right-4demos-494d6d4/rotateRight/`.
