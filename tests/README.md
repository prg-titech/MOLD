# 回帰テストのデータ

- `recordings/` は Kanon で記録した実演。`recorded_stage_tests.rs` は各事例の `request.json` を実行し、`expected.json` に指定した段階を照合する。参照実装との比較を指定する場合は、同じディレクトリに `reference.mjs` を置く。
- `data/list_methods/` の各メソッドのディレクトリには、メソッド全体の検証に使う要求と参照プログラムがある。同階層の `*_request.json` は手書きの実演で、合成したリスト操作を別の入力で検査するために使う。
- `generated/` は、記録した実演に短いリストの境界例を加えたテスト入力。`append` は長さ1、`popBack` は長さ2の実演を加えて参照実装と比較する。リポジトリのルートで `node tests/generated/make.mjs` を実行すると再生成できる。

[テストの実行方法](../README.md#テスト) · [論文の評価の再現](../docs/evaluation_cases/README.md)
