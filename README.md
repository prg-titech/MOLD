# MOLD

MOLDは、可視化されたデータ構造への直接操作から、データ構造を更新するメソッドを合成するシステムです。
複数の実演からオブジェクトの生成と代入の雛形を作り、値や参照を求める部分をescher-tsで合成します。

## デモ

[ブラウザで試す](https://prg-titech.github.io/MOLD/)

1. エディタにクラスと、実演するメソッドの呼び出しを書きます。
2. 呼び出しの括弧にマウスを合わせ、**set test**をクリックします。
3. 開いたウィンドウの**Edit**からノードや辺を操作し、呼び出し後の状態を示して**accept**をクリックします。
4. 同じメソッドの各呼び出しで実演を作り、**Synthesize**をクリックします。

合成したメソッドは、実演との一致を検証してからエディタに反映します。
実演していない入力での正しさを保証するものではありません。

## ローカルでの実行

Node.js 22、pnpm 10.30.1、Rust、Python 3を使用します。
リポジトリのルートで次を実行してください。

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.114 --locked
pnpm --dir external/escher-ts install --frozen-lockfile
pnpm --dir external/escher-ts build
node web/scripts/build-wasm.mjs
npm --prefix Kanon install
REFSYN_DIR="$PWD" npm --prefix Kanon run build-refsyn-runtime
REFSYN_DIR="$PWD" npm --prefix Kanon run verify-refsyn-browser
npm --prefix Kanon run build-pages
python3 -m http.server 8000 --directory Kanon/dist
```

ビルド後、[http://localhost:8000/](http://localhost:8000/)を開いてください。
wasm-bindgen-cliのバージョンは、`Cargo.lock`内のwasm-bindgenと合わせてください。

## テスト

上のビルドを終えてから、リポジトリのルートで次を実行してください。
各テストの対象は[テスト一覧](docs/TESTS.md)を参照してください。

```sh
cargo fmt --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test --locked
node --test runtime/*.test.mjs
npm --prefix web ci
npm --prefix web test
pnpm --dir external/escher-ts test:run
npm install --ignore-scripts --prefix Kanon/external/escodegen
(cd Kanon && npx jest --testPathIgnorePatterns external testize-argument-overlay)
```

## 評価資料

評価条件、入力、結果と再現手順は[評価資料](docs/evaluation_cases/README.md)を参照してください。

## 利用ソフトウェア

グラフの表示と編集には[Kanon](https://github.com/prg-titech/Kanon)、式の合成には[yudaitnb/escher-ts](https://github.com/yudaitnb/escher-ts)を基にした実装を使用しています。
同梱ソフトウェアの出典とライセンスは[第三者ソフトウェアの表示](THIRD_PARTY_NOTICES.md)を参照してください。
