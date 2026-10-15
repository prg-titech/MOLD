# Third-party software

MOLD includes source from these projects:

- **Kanon**: adapted from https://github.com/prg-titech/Kanon under the MIT license. See `Kanon/LICENSE`. The Pages artifact includes `KANON-LICENSE.txt`.
- **escher-ts**: the source included in `external/escher-ts/` was copied from a fork of https://github.com/yudaitnb/escher-ts and includes changes used by MOLD. Its `package.json` declares the ISC license.
- **escodegen**: included in `Kanon/external/escodegen/`, with its original `LICENSE.BSD` and `LICENSE.source-map` files.
- **esprima**: `Kanon/external/esprima.js`, which the Kanon README describes as taken from https://unpkg.com/esprima@3.1.1/dist/esprima.js ; its BSD license notice (jQuery Foundation, Inc. and Contributors) is in the file.

The Escher-Scala implementation is not included. Its research references are listed in the escher-ts README.

## Versions and changes

The Rust core, `runtime/`, `scripts/run_escher.js`, `scripts/validate_method.mjs` and `web/` are taken unchanged from RefSyn (https://github.com/ta-yoshi02/RefSyn) commit `86872f9f868dd30e8e60b1d2d690fa63b696170a`, the same project's development repository. The bundled sources are the versions that commit pins:

| Source | Upstream | Bundled commit | Changes in MOLD |
| --- | --- | --- | --- |
| `Kanon/` | https://github.com/ta-yoshi02/Kanon (fork of prg-titech/Kanon) | `60fa5c8e80d05a28dd12438ee1f4876a49bba79f` | `README.md` points to the MOLD README; the `preinstall` script (`git submodule update`) is removed from `package.json` because escodegen is bundled; `.github/`, `.gitmodules` and `.DS_Store` files are not included |
| `Kanon/external/escodegen/` | https://github.com/estools/escodegen | `0e8280aa061a0dbefb32d277a05015baa7f3e7f2` (1.8.0) | none; `test/3rdparty/ext-core-3.1.0.js` is stored with LF line endings (Kanon's `.gitattributes` normalizes text files) and is otherwise identical |
| `external/escher-ts/` | https://github.com/ta-yoshi02/escher-ts (fork of yudaitnb/escher-ts) | `4e7c4bca45d98a0b5f2f76fd70486ed823c731f1` | none |

These can be checked against the upstream repositories: `git rev-parse HEAD:external/escher-ts` in MOLD equals `git rev-parse 4e7c4bc^{tree}` in escher-ts, and `diff -r` between a `git archive` of Kanon `60fa5c8` and `Kanon/` (ignoring `external/escodegen` and build output) shows only the changes listed above.

The first MOLD publication bundled Kanon `82d23adcab8549e11d5e846f0c239c8c90682f8f` and escher-ts `e187df0795af897ba208f8e2e7b801236e045c86` with the same MOLD changes.
