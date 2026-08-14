# 実行時依存関係

このアプリはビルド工程を持たないVanilla HTML/CSS/JavaScriptアプリです。

| 名称 | 固定版・URL | 用途 | ライセンス | 外部通信 |
|---|---|---|---|---|
| MathJax | 3.2.2 / jsDelivr | 数式表示 | Apache-2.0 | 初回読込時にjsDelivr |
| MathLive | 0.98.4 / unpkg | 数式入力 | MIT | 初回読込時にunpkg |
| BIZ UDPGothic, Outfit | Google Fonts | 文字表示 | OFL-1.1 | 初回読込時にGoogle Fonts |

MathJaxの設定を`head`で先に宣言し、MathLiveは`body`末尾で読み込みます。問題生成、採点、履歴保存に外部API・分析ツール・広告・トラッカーは使用しません。CDNが利用できない場合は、ページを再読み込みしてネットワーク接続を確認してください。生のLaTexを意図して表示する設計にはしていません。
