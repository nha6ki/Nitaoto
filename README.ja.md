# Nitaoto（Web版）

[English](README.md) · **日本語**

**[Web版を開く](https://nha6ki.github.io/Nitaoto/)** · [Android版を入手](https://github.com/nha6ki/Nitaoto-Android/blob/main/README.ja.md) · [技術資料](TECHNICAL.ja.md) · [検索方式の比較実験](EVALUATION.ja.md)

身近な音を最長5秒録音すると、**1,530種類・2,594件**の収録音から、似ている音を最大5種類、各1件ずつ提案します。Web版は初回に日本語で開きます。画面上部の「English」または「日本語」で表示言語を切り替えられます。

![Web版のホームの録音ボタン、聴き比べのスペクトログラム、音の一覧で「雨」を開いた画面](web-screens.ja.png)

## マイクを使わずに試す

[雨の録音](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918)を開き、「似た音を探す」から「2位」を選びます。「雨」と「竹林のざわめき」を再生して聴き比べてみてください。

<details>
<summary>スペクトログラムを見比べる</summary>

「スペクトログラム」を選ぶと、2つの音を見比べられます。上に行くほど周波数が高く、明るい色ほど音が強いことを示します。YAMNetで求めた類似度は **87.9点** です。

<p align="center"><img src="comparison.ja.png" width="460" alt="雨と竹林のざわめきのスペクトログラム。類似度は87.9点。"></p>

</details>

## 3つの使い方

- **ホーム** — 「録音を始める」でマイクの使用を許可し、0.5〜5秒録音します。「停止して探す」で早めに終了できます。最初は全体を検索します。「目立つ部分で探す」が表示されたら、その区間でも検索できます。
- **聴き比べ** — 「ペアをシャッフル」で両方の音を入れ替えます。「Bだけシャッフル」でAを固定したまま別の音と比べられます。
- **音の一覧** — 名前や分類で収録音を探し、お気に入りに登録できます。「似た音を探す」では、別の種類の音を3件提案します。

### 点数の見方

全画面でYAMNetの特徴量のコサイン類似度を使い、順位を決めてから小数第1位まで表示します。点数は音の特徴の近さを表します。同じ音源である確率は示しません。検索に失敗したら、ホームを離れる前に同じ録音で再検索できます。

Web版と[Android版 v1.1.0](https://github.com/nha6ki/Nitaoto-Android/releases/tag/v1.1.0)では、収録音、YAMNetモデル、検索用データ、グラフ、点数の計算方法が共通です。

## 録音と保存内容

録音はブラウザ内で解析します。録音やその特徴量を外部に送信せず、録音をファイルに保存することもありません。録音を消す、録り直す、ホームを離れるといった操作で破棄します。

ブラウザに設定とお気に入りを保存します。探索履歴には「ホーム」と「音の一覧」で最後まで再生した収録音のIDが最大30件残ります。「聴き比べ」での再生は履歴に残りません。[探索履歴](https://nha6ki.github.io/Nitaoto/sounds.html#recent)では、記録をオフにしたり、お気に入りを残して履歴を消したりできます。Web版は必要に応じてデータを読み込みます。オフラインで使う場合はAndroid版をご利用ください。

## 収録音の出典と利用条件

収録音は14の大分類と77の小分類に分かれ、1種類あたり最大15件です。各録音の出典と利用条件は「録音情報と出典」または[出典一覧](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.1.0/Nitaoto-Credits.html)で確認できます。

## 手元で実行する

Ubuntu 24.04、libsndfile 1.2.2（libsndfile1）、Python 3.12、Node.js 20以上を用意し、リポジトリのルートで実行します。

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 build_search.py
node check_search.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

[ローカルのプレビュー](http://127.0.0.1:8000/)を開きます。マイクを使うには、この例のようにループバックアドレスを使うか、HTTPSで配信してください。

ビルドの入力は **v1.0.0のAPK** に固定しています。自動で取得したAPKのSHA-256を照合し、収録音、出典、モデルを取り出して、v1.1.0と共通の検索用データとグラフを再生成します。APKをすでにお持ちの場合は、ビルドコマンドを `python3 build_search.py /path/to/Nitaoto-1.0.0.apk` に置き換えられます。どちらの場合もLiteRT.jsの取得にはインターネット接続が必要です。`public/` は `site/` のファイルと取得したデータからビルドのたびに再生成されます。

不具合は [Issues](https://github.com/nha6ki/Nitaoto/issues) にお寄せください。投稿は公開されるため、録音や個人情報は含めないでください。
