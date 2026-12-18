# Nitaoto

**この音、何に似てる？**　身近な音を最長5秒録音すると、1,530種類の中から似ている音が最大5種類見つかります。録音と候補を交互に聴いたり、音の高さや強さの変化をグラフで見比べたりできます。

[**Web版を開く**](https://nha6ki.github.io/Nitaoto/)　·　[Android版を入手](https://github.com/nha6ki/Nitaoto-Android)　·　[技術資料](TECHNICAL.md)　·　[方式の選定と比較実験](EVALUATION.md)

Select **English** in the web app header to switch languages. You can search the catalog in English or Japanese. Your browser remembers your choice.

Web版は初回に日本語で開きます。画面右上の「English」または「日本語」で、録音や聴き比べを続けながら表示言語を切り替えられます。

## マイクを使わずに試す

[雨の音を開く](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918) → **似た音を探す** → **候補 2** の順に選んでください。AとBを聴いたら「Bの正体を見る」を押してみましょう。

<details>
<summary>答えとスペクトログラムを見る</summary>

Bは「竹林のざわめき」です。スペクトログラムでは、上に行くほど高い音を、明るい色ほど強い音を表します。高い音が短く目立つところに注目して、もう一度聴いてみてください。

<p align="center"><img src="comparison.png" width="480" alt="雨と竹林のざわめきのスペクトログラム。音域と強弱の類似度は77点"></p>

</details>

## 3つの楽しみ方

| 画面 | できること |
| --- | --- |
| [ホーム](https://nha6ki.github.io/Nitaoto/) | 「録音を始める」でマイクを許可し、0.5〜5秒録音します。「停止して探す」で早めに終了できます。意図した音が自動選択の区間から外れたら「全体で探す」を試してください。 |
| [聴き比べ](https://nha6ki.github.io/Nitaoto/listen.html) | AとBを聴いて、Bの正体を当てます。「Bだけシャッフル」でAを固定したまま、別の音と比べられます。 |
| [音の一覧](https://nha6ki.github.io/Nitaoto/sounds.html) | 名前や分類から収録音を探し、お気に入りに登録できます。「Bに似た音を探す」で、気になった音から次の候補へ進めます。 |

**点数の読み方**　ホームでは通常、音響モデルが捉えた特徴の近さを示します。聴き比べでは音域と強弱の分布の重なりを示します。どちらも音の正体を言い当てた確率ではありません。[候補の順番と点数が一致しない理由](TECHNICAL.md#scores)も解説しています。

## 録音と保存内容

- マイクを使うのは録音するときだけです。Web版はブラウザ内で解析し、録音やその特徴量をサーバーに送信せず、ファイルにも保存しません。録音を消す、録り直す、別のページに移るといった操作で破棄します。
- Web版は検索モデルや収録音、グラフなどを必要に応じてサイトから読み込みます。インストール後にオフラインで使う場合は [Android版](https://github.com/nha6ki/Nitaoto-Android) が利用できます。
- ブラウザにはお気に入り、探索履歴（収録音のIDを最大30件）、配色などの設定を保存します。[探索履歴](https://nha6ki.github.io/Nitaoto/sounds.html#recent)で記録をオフにしたり、お気に入りを残して履歴だけを消したりできます。

## 収録音と出典

Web版とAndroid版1.0.0は、**1,530種類・2,594件**の収録音を共有しています。14の大分類と77の小分類があり、1種類あたり最大15件です。各録音の原題、録音者、出典、利用条件は「録音情報と出典」または[出典一覧（HTML）](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-Credits.html)で確認できます。再利用の際は各録音の条件を確認してください。

## Web版を手元で動かす

このリポジトリはWeb版のソースと検証資料を管理しています。Python 3.10以降とNode.js 18以降を用意し、リポジトリのルートで実行します。追加のパッケージのインストールは不要です。ビルド時に公開APKとLiteRT.jsの配布ファイルを取得するため、ネットワーク接続が必要です。

```sh
python3 build_search.py
node check_search.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

[ローカルプレビュー](http://127.0.0.1:8000/)を開きます。マイクにはHTTPSまたはローカル環境でアクセスしてください。公開APKが手元にある場合は、最初のコマンドを `python3 build_search.py /path/to/Nitaoto-1.0.0.apk` に置き換えられます。

- [技術資料](TECHNICAL.md) — 録音から候補表示までの処理、点数とグラフの算出、データ更新手順
- [方式の選定と比較実験](EVALUATION.md) — YAMNetを選んだ理由、雑音と短い音への対策、評価の限界、集計の再現方法

不具合は [Issues](https://github.com/nha6ki/Nitaoto/issues) へ。利用した画面、操作手順、OSとブラウザが分かると調査に役立ちます。投稿は公開されるため、録音や個人情報は含めないでください。
