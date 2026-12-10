# MOLD

MOLDは、可視化されたデータ構造への直接操作から、データ構造を更新するメソッドを合成するシステムです。
複数の実演からオブジェクトの生成と代入の雛形を作り、値や参照を求める部分をescher-tsで合成します。

## デモ

[ブラウザで試す](https://prg-titech.github.io/MOLD/)

1. **Select sample** で `mold_hogehoge.js` を選びます。
2. メソッドの呼び出しの括弧にマウスを合わせ、**set test** をクリックします。
3. **Edit** で呼び出し後の望ましい状態を作り、**accept** をクリックします。
4. 手順2・3を各呼び出しで繰り返します。
5. **Synthesize** をクリックすると、合成されたメソッドがエディタに反映されます。

## ローカルでの実行

Node.js 22、pnpm 10.30.1、Rustを使用します。
リポジトリのルートで、escher-tsをビルドしてから合成サーバーを起動してください。

```sh
pnpm --dir external/escher-ts install --frozen-lockfile
pnpm --dir external/escher-ts build
cargo run
```

別のターミナルでKanonを起動し、[http://localhost:8000/](http://localhost:8000/)を開いてください。

```sh
cd Kanon
npm install
npm start
```

## テスト

上のescher-tsのビルドに加えて、WebAssemblyをビルドしてください。
wasm-bindgen-cliのバージョンは、`Cargo.lock`内のwasm-bindgenと合わせてください。

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.114 --locked
node web/scripts/build-wasm.mjs
```

そのうえで、リポジトリのルートで次を実行してください。
回帰テストで使う入力と期待値は[テストデータの説明](tests/README.md)を参照してください。

```sh
cargo fmt --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test --locked
node --test runtime/*.test.mjs
node --test tests/js/list-synthesis.test.mjs
npm --prefix web ci
npm --prefix web test
pnpm --dir external/escher-ts test:run
npm install --ignore-scripts --prefix Kanon/external/escodegen
(cd Kanon && npx jest --testPathIgnorePatterns external testize-argument-overlay '<rootDir>/dist/' --modulePathIgnorePatterns '<rootDir>/dist/')
```

## 評価資料

論文の評価（各メソッドの合成結果とAscendRecとの比較）の条件、入力、結果と再現手順は[評価資料](docs/evaluation_cases/README.md)を参照してください。

## 利用ソフトウェア

グラフの表示と編集には[Kanon](https://github.com/prg-titech/Kanon)、式の合成には[yudaitnb/escher-ts](https://github.com/yudaitnb/escher-ts)を基にした実装を使用しています。
同梱ソフトウェアの出典とライセンスは[第三者ソフトウェアの表示](THIRD_PARTY_NOTICES.md)を参照してください。
