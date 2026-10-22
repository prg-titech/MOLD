# 第三者ソフトウェアの表示

MOLDには、次のソフトウェアを同梱しています。

- **Kanon**：[prg-titech/Kanon](https://github.com/prg-titech/Kanon)を基に、MOLDの合成機能を組み込んでいます。MITライセンスです（[ライセンス本文](Kanon/LICENSE)）。
- **escher-ts**：[yudaitnb/escher-ts](https://github.com/yudaitnb/escher-ts)から派生した、MOLD向けの変更を含む実装です。ISCライセンスです（[package.json](external/escher-ts/package.json)）。
- **escodegen**：JavaScriptのコード生成に[estools/escodegen](https://github.com/estools/escodegen)を使用しています。[LICENSE.BSD](Kanon/external/escodegen/LICENSE.BSD)と[LICENSE.source-map](Kanon/external/escodegen/LICENSE.source-map)を同梱しています。
- **esprima**：Kanonは構文解析にnpmの[esprima](https://github.com/jquery/esprima) 3.1.3（BSD-2-Clause）を使い、公開デモにはそのパッケージを含めています。リポジトリにある`Kanon/external/esprima.js`（[esprima 3.1.1の配布ファイル](https://unpkg.com/esprima@3.1.1/dist/esprima.js)、BSDライセンスの表示はファイル内）は、上流のKanonから引き継いだもので、現在は読み込まれていません。

Kanonが利用するその他のライブラリは[KanonのREADME](Kanon/README.md#利用ライブラリ)を参照してください。
MOLD独自部分のライセンスは未設定です。
