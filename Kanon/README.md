# Kanon source in MOLD

This directory contains the Kanon graph editor source used by the MOLD demo. Kanon originated in [prg-titech/Kanon](https://github.com/prg-titech/Kanon); this copy includes the MOLD integration. Its MIT license is in `LICENSE`.

Build and run the complete demo using the instructions in the [MOLD README](../README.md). The original Kanon project and its independent demo remain at https://prg-titech.github.io/Kanon/ .

Kanon uses these libraries (from the upstream README): [vis.js](https://github.com/almende/vis), [Ace](https://github.com/ajaxorg/ace), [esprima](https://github.com/jquery/esprima/tree/3.1.1) (`external/esprima.js`, taken from https://unpkg.com/esprima@3.1.1/dist/esprima.js), [escodegen](https://github.com/estools/escodegen) (`external/escodegen/`), [jQuery](https://github.com/jquery/jquery) and [jQuery UI](https://github.com/jquery/jquery-ui). It refers to [Live Editor](https://github.com/Khan/live-editor).
