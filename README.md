# Nitaoto

<a name="日本語"></a>

**English** · [日本語](README.ja.md)

**[Open the web app](https://nha6ki.github.io/Nitaoto/)** · [Get the Android app](https://github.com/nha6ki/Nitaoto-Android) · [Run locally](#run-locally)

**What sounds like rain?** Record up to five seconds of audio or start with a clip from the catalog. Nitaoto searches **2,594 recordings across 1,530 sound types**. A microphone search returns up to five matches, one per type.

The web app opens in Japanese on your first visit. Select **English** in the header to switch languages. Your browser remembers your choice. You can search the catalog in either language.

![Nitaoto on the web. Home shows the recording controls, Listen compares two spectrograms, and Catalog shows the Rainfall clip.](web-screens.png)

## Try it without a microphone

1. Open [Rainfall](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918) and select **English** if needed.
2. Choose **Find similar sounds**, then **Rank 2**.
3. Play **Rainfall** and **Bamboo forest** to hear how they compare.

<details>
<summary>Compare the spectrograms</summary>

Select **Spectrogram** to compare the two clips. Higher frequencies appear near the top of each plot. Brighter colors indicate a stronger signal.

The two clips score **87.9/100** using YAMNet.

<p align="center"><img src="comparison.png?v=545cb5ef" width="460" alt="Spectrograms of rainfall and a bamboo forest, with a similarity score of 87.9 out of 100."></p>

</details>

## Explore the collection

- **[Home](https://nha6ki.github.io/Nitaoto/)** — Select **Start recording** and allow microphone access. Record for 0.5 to 5 seconds. Select **Stop and search** to finish early. The first search uses the full recording. If a distinct sound stands out, choose **Search this part** to focus on it.
- **[Listen](https://nha6ki.github.io/Nitaoto/listen.html)** — Choose **Shuffle pair** to replace both sounds or **Shuffle B only** to keep A and change B.
- **[Catalog](https://nha6ki.github.io/Nitaoto/sounds.html)** — Browse by category, search by name, or save favorites. Select **Find similar sounds** to explore three suggestions from different sound types.

### How to read the scores

Home, Listen and Catalog compare YAMNet features using cosine similarity. We rank the unrounded scores and display one decimal place. A high score indicates similar audio features. It is not the probability of a shared source. If a search fails, retry with the same recording before leaving Home.

[Compare three search methods](EVALUATION.md) · [Technical notes](TECHNICAL.md) · [Ranks for the original recordings](evaluation-clean.csv)

## Privacy and offline use

Your browser analyzes microphone audio locally. Nitaoto never uploads your recording or its extracted features and never saves the recording to a file. Clearing the recording, recording again, or leaving Home discards it.

Your browser saves your preferences and favorites. History stores the IDs of up to 30 catalog clips you played to the end on Home or in Catalog. Playing a clip in Listen does not add it to History. You can turn off history or clear it without losing your favorites. [Manage history](https://nha6ki.github.io/Nitaoto/sounds.html#recent)

The web app downloads the model, audio clips, and charts as needed. For offline use, install [Nitaoto for Android](https://github.com/nha6ki/Nitaoto-Android). The Android app follows your device’s language preferences automatically.

## Recordings and licenses

The web app and [Android v1.1.0](https://github.com/nha6ki/Nitaoto-Android/releases/tag/v1.1.0) share the recordings, YAMNet model, search index, charts and scoring rules. The catalog covers 14 categories and 77 subcategories, with up to 15 clips per sound type. Before reusing a clip, check its source and license under **Recording details and credits** or in the [full credits and license list](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.1.0/Nitaoto-Credits.html).

## Run locally

This repository contains the web app source and evaluation data. Use Ubuntu 24.04, libsndfile 1.2.2 (libsndfile1), Python 3.12 and Node.js 20 or newer. Install the pinned packages in a virtual environment. From the repository root, run the following commands.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 build_search.py
node check_search.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [the local preview](http://127.0.0.1:8000/). For microphone access, use a loopback address like this one or serve the app over HTTPS.

The build still requires the **v1.0.0 APK** as a fixed source of audio, credits and model weights. It downloads that file, verifies its SHA-256 checksum and regenerates the index and charts used in v1.1.0. If you already have the APK, replace the build command with `python3 build_search.py /path/to/Nitaoto-1.0.0.apk`. Both options require internet access to fetch the LiteRT.js runtime. The build regenerates `public/` from the files in `site/` and the downloaded assets.

Please report problems in [Issues](https://github.com/nha6ki/Nitaoto/issues). Include your browser, operating system, and steps to reproduce the issue. Reports are public. Leave out recordings and personal information.
