# Nitaoto

**[Open the web app](https://nha6ki.github.io/Nitaoto/)** · [Get the Android app](https://github.com/nha6ki/Nitaoto-Android) · [Run locally](#run-locally) · [日本語](#日本語)

**What sounds like rain?** Record up to five seconds of audio or start with a clip from the catalog. Nitaoto searches **2,594 recordings across 1,530 sound types**. A microphone search returns up to five matches, one per type.

The web app opens in Japanese on your first visit. Select **English** in the header to switch languages. Your browser remembers your choice. You can search the catalog in either language.

## Try it without a microphone

1. Open [Rainfall](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918) and select **English** if needed.
2. Choose **Find similar sounds**, then **Match 2**.
3. Play A and B. Can you tell what B is? Select **Reveal sound B** to check.

<details>
<summary>See the answer and compare the spectrograms</summary>

B is **Bamboo forest**. Select **Spectrogram** to compare the two clips. Higher frequencies appear near the top of each plot. Brighter colors indicate more energy.

The screenshot below shows the Japanese interface. The two clips score **77/100** for overlap in frequency and loudness.

<p align="center"><img src="comparison.png" width="460" alt="Spectrograms of rainfall and a bamboo forest, with a frequency and loudness similarity score of 77 out of 100."></p>

</details>

## Explore the collection

- **[Home](https://nha6ki.github.io/Nitaoto/)** — Select **Start recording** and allow microphone access. Record for 0.5 to 5 seconds. Select **Stop and search** to finish early. If the app focuses on the wrong part, select **Use full recording**.
- **[Listen](https://nha6ki.github.io/Nitaoto/listen.html)** — Guess the identity of sound B. **Shuffle B only** keeps A and picks a new B with a similar frequency and loudness profile.
- **[Catalog](https://nha6ki.github.io/Nitaoto/sounds.html)** — Browse by category, search by name, or save favorites. Select **Find similar sounds** to explore three suggestions from different sound types.

### How to read the scores

Home normally compares audio features extracted by YAMNet. The catalog also uses YAMNet to rank suggestions. When you compare two clips in Catalog or Listen, the displayed score measures how closely their frequency and loudness distributions overlap. That’s why a lower-ranked suggestion can have a higher displayed score.

If the model is unavailable, Home uses the frequency and loudness comparison instead. Neither score tells you how likely the sounds are to share a source.

[Compare nine search methods](https://nha6ki.github.io/projects/nitaoto/evaluation/) · [Technical notes in Japanese](TECHNICAL.md) · [Evaluation methods and Python code in Japanese](EVALUATION.md) · [Results (CSV)](evaluation.csv)

## Privacy and offline use

Your browser analyzes microphone audio locally. Nitaoto never uploads your recording or its extracted features and never saves the recording to a file. Clearing the recording, recording again, or leaving Home discards it.

Your browser stores preferences, favorites, and the IDs of up to 30 catalog clips you’ve played to the end. You can turn off history or clear it without losing your favorites. [Manage history](https://nha6ki.github.io/Nitaoto/sounds.html#recent)

The web app downloads the model, audio clips, and charts as needed. For offline use, install [Nitaoto for Android](https://github.com/nha6ki/Nitaoto-Android). The Android app follows your device’s language preferences automatically.

## Recordings and licenses

The web app and Android v1.0.0 share the same recordings, model, and search index. The catalog covers 14 categories and 77 subcategories, with up to 15 clips per sound type. Before reusing a clip, check its source and license under **Recording details and credits** or in the [full credits and license list](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-Credits.html).

## Run locally

This repository contains the web app source and evaluation data. Use Python 3.10 or later and Node.js 18 or later. No additional packages are required. From the repository root, run the following commands.

```sh
python3 build_search.py
node check_search.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [the local preview](http://127.0.0.1:8000/). For microphone access, use a loopback address like this one or serve the app over HTTPS.

The build downloads the Android v1.0.0 APK, verifies its SHA-256 checksum, and extracts the shared assets. If you already have the APK, replace the first command with `python3 build_search.py /path/to/Nitaoto-1.0.0.apk`. Both options require internet access to fetch the LiteRT.js runtime. The build regenerates `public/` from the files in `site/` and the downloaded assets.

Please report problems in [Issues](https://github.com/nha6ki/Nitaoto/issues). Include your browser, operating system, and steps to reproduce the issue. Reports are public. Leave out recordings and personal information.

## 日本語

**[Web版を開く](https://nha6ki.github.io/Nitaoto/)** · [Android版を入手](https://github.com/nha6ki/Nitaoto-Android#日本語) · [技術資料](TECHNICAL.md) · [検索方式の比較実験](EVALUATION.md) · [English](#nitaoto)

身近な音を最長5秒録音すると、**1,530種類・2,594件**の収録音から、似ている音を最大5種類、各1件ずつ提案します。Web版は初回に日本語で開きます。画面上部の「English」または「日本語」で表示言語を切り替えられます。

### マイクを使わずに試す

[雨の録音](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918)を開き、「似た音を探す」から「候補 2」を選びます。AとBを聴いて、何の音か予想してから「Bの正体を見る」を押してください。

### 3つの使い方

- **ホーム** — 「録音を始める」でマイクの使用を許可し、0.5〜5秒録音します。「停止して探す」で早めに終了できます。意図した音が自動選択の区間から外れたら「全体で探す」をお試しください。
- **聴き比べ** — AとBを聴いて、Bが何の音か当ててみてください。「Bだけシャッフル」でAを固定したまま別の音と比べられます。
- **音の一覧** — 名前や分類で収録音を探し、お気に入りに登録できます。「似た音を探す」では、別の種類の音を3件提案します。

録音検索では通常、YAMNetで音の特徴を比較します。「音の一覧」の候補もYAMNetで選びますが、聴き比べで表示する点数は音域と強弱の分布の重なりを示します。このため、候補の順番と点数の高さが一致しないことがあります。どちらの点数も、音の正体を言い当てる確率ではありません。

### 録音と保存内容

録音はブラウザ内で解析します。録音やその特徴量を外部に送信せず、録音をファイルに保存することもありません。録音を消す、録り直す、ホームを離れるといった操作で破棄します。

ブラウザには設定、お気に入り、探索履歴（収録音のIDを最大30件）を保存します。[探索履歴](https://nha6ki.github.io/Nitaoto/sounds.html#recent)では、記録をオフにしたり、お気に入りを残して履歴を消したりできます。Web版は必要に応じてデータを読み込みます。オフラインで使う場合はAndroid版をご利用ください。

収録音は14の大分類と77の小分類に分かれ、1種類あたり最大15件です。各録音の出典と利用条件は「録音情報と出典」または[出典一覧](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-Credits.html)で確認できます。

### 手元で実行する

Python 3.10以降とNode.js 18以降を用意し、リポジトリのルートで[ローカル実行手順](#run-locally)の3つのコマンドを順に実行します。ビルド時に公開APKとLiteRT.jsを取得するため、インターネット接続が必要です。

不具合は [Issues](https://github.com/nha6ki/Nitaoto/issues) にお寄せください。投稿は公開されるため、録音や個人情報は含めないでください。
