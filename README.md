# Nitaoto

<a name="日本語"></a>

**English** · [日本語](README.ja.md)

**[Open the web app](https://nha6ki.github.io/Nitaoto/)** · [Get the Android app](https://github.com/nha6ki/Nitaoto-Android) · [Run locally](#run-locally)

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

[Compare nine search methods](https://nha6ki.github.io/projects/nitaoto/evaluation/) · [Technical notes](TECHNICAL.md) · [Evaluation methods and Python code](EVALUATION.md) · [Results (CSV)](evaluation.csv)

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
