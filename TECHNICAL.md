# How Nitaoto finds similar sounds

<a name="日本語"></a>

**English** · [日本語](TECHNICAL.ja.md)

[README](README.md) · [Search evaluation](EVALUATION.md) · [Android release](https://github.com/nha6ki/Nitaoto-Android)

The web app and Android v1.0.0 share a catalog of **2,594 recordings across 1,530 sound types**. Both use YAMNet to find sounds with similar acoustic features. When you compare two catalog clips, a separate score shows how closely their frequency and loudness distributions overlap. The code links below point to the web implementation.

<a id="scores"></a>

## Why the highest score can appear last

Open [Rainfall](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918) in **Catalog** and choose **Find similar sounds**. YAMNet sets the order. The two overlap percentages determine the score you see when you compare each pair.

| Rank | Match | Frequency overlap | Loudness overlap | Score out of 100 |
| ---: | --- | ---: | ---: | ---: |
| 1 | Rain on a pond | 38% | 54% | 46 |
| 2 | Bamboo forest | 58% | 96% | 77 |
| 3 | Wind chime | 79% | 86% | 83 |

For **Bamboo forest**, the clips have similar loudness profiles relative to their own peaks. Their energy is distributed quite differently across frequencies. Averaging 58 and 96 gives **77**. Neither this score nor a YAMNet score estimates the probability that the sounds share a source.

| Where you start | How Nitaoto selects matches | Displayed score |
| --- | --- | --- |
| Home, microphone | Up to five types ranked by YAMNet cosine similarity | Similarity × 100, rounded |
| Home, model unavailable | Up to five types ranked by overlap | Overlap |
| Catalog, Find similar sounds | Three types ranked in advance using YAMNet | Overlap |
| Listen, initial pairs or full shuffle | Pairs drawn from the catalog suggestions | Overlap |
| Listen, Shuffle B only | Keeps A and randomly chooses a new B from the eight highest-ranked types by overlap, excluding the current B type and avoiding the previous one when possible | Overlap |

Each search keeps only the best match per type. For catalog pairs, Nitaoto also excludes A’s type and clips with the same normalized recordist name as A. Microphone searches apply neither exclusion. The [development evaluation](EVALUATION.md) used a different rule so it could measure how often a search recovered the original type.

## From microphone input to matches

### 1. Capture the recording

After you select **Start recording**, [home.js](site/home.js) requests mono audio through `getUserMedia` with echo cancellation, noise suppression and automatic gain control disabled. Browsers and devices may handle these settings differently.

The app uses an [AudioWorklet](site/capture.js) when available and falls back to a ScriptProcessor. It resamples the audio with an OfflineAudioContext and converts it to **32 kHz mono, 16-bit PCM**. A recording must last **0.5 to 5 seconds**.

### 2. Find the most prominent sound

A short sound can be hard to find when most of a recording is background noise. The [analysis worker](site/analysis.js) measures mean square amplitude (power) in 25 ms frames. It asks for another recording if the sample range is below 64 or the loudest frame has a root mean square (RMS) amplitude below 32, in 16-bit PCM units.

1. For recordings of at least 1.5 seconds, estimate background power near the 20th percentile of frame power. Keep the full recording if peak power is less than six times the background. Shorter recordings also stay intact.
2. Mark frames at or above the largest of three thresholds — five times the background power, 0.3% of peak power, or 1,024. A gap of at least 0.8 seconds below threshold separates groups. Sum the power above background across marked frames in each group and keep the group with the largest sum.
3. Add up to 75 ms at each end and extend the selection to at least one second. Keep the full recording if trimming would remove less than 0.5 seconds.

A loud interruption can win over the intended sound. **Use full recording** repeats the search with the entire clip.

### 3. Extract a YAMNet embedding

An embedding is a vector of numbers that describes a sound. The catalog vectors are precomputed, so only the microphone input needs to pass through the model at search time.

- **Prepare the signal.** Apply a 33-tap low-pass filter, downsample to 16 kHz and subtract the mean. Scale the signal to an RMS amplitude of 0.08 or a peak amplitude of 0.97, whichever limit is reached first.
- **Process overlapping windows.** Each window contains 15,600 samples (0.975 seconds). Advance by 7,680 samples (0.48 seconds) and align the final window with the end of the clip. Pad shorter inputs with trailing zeros.
- **Extract features.** Each window produces 1,024 values. The [bundled model](https://nha6ki.github.io/Nitaoto/YAMNet.txt) exposes pooled activations from tensor 115 in place of the classification output at tensor 120. The trained weights are unchanged.
- **Combine windows.** Add 128 to each signed 8-bit value and sum each component across windows. Rescale the largest component to 255 and round to unsigned bytes. Summing and averaging give the same vector direction before rounding. The search does not align individual events in time.

### 4. Rank the sound types

Cosine similarity measures how closely two vectors point in the same direction. For query `q` and catalog vector `x`, divide their dot product by the product of their lengths.

**Account for background noise** is on by default. Each catalog clip has a second vector `x′` computed after adding pink noise at an 8 dB signal-to-noise ratio (SNR). Nitaoto uses `max(cos(q, x), cos(q, x′))` for that clip. The microphone audio itself stays unchanged. The [noise experiment](EVALUATION.md#noise) explains the trade-off.

[Home](site/home.js) sorts by unrounded similarity, breaks ties by ascending clip ID and keeps the first clip of each type. It displays the top five. If the second index fails to load, the app uses the original vectors alone. If model inference fails and the audio profiles are available, Home switches to the overlap score and indicates the change.

<a id="warnings"></a>

### 5. Help the listener judge the results

If the signal changes very little, Home asks you to review the recording before selecting **Show suggestions**. A small gap between high and low ranks can also trigger a warning, but that warning alone leaves the matches visible. If neither warning applies and the recording is shorter than two seconds, Home suggests recording for longer.

<details>
<summary>How the web app checks signal variation and rank separation</summary>

- For each complete 25 ms frame, compute the sample variance and the mean squared difference between consecutive samples. For each measure, divide the 90th percentile by the 10th percentile, with a denominator floor of `1e-9`. Call the two ratios `p` and `d`. The signal has low variation if `(p < 2 and d < 1.5) or (p < 4 and d < 1.23)`.
- Let `s` be the top cosine similarity and `g` the gap between the first and 50th distinct types, before multiplying by 100. The warning threshold is `g < 0.0968` with noise handling enabled and `s + 4g < 1.3113` otherwise. This test applies only to YAMNet rankings.

</details>

## How the overlap score and charts work

[search.js](site/search.js) compares two distributions for each clip. The **frequency profile** measures the share of energy in 25 bands. The **loudness profile** counts 25 ms frames in 12 level bins, spaced 5 dB apart relative to the loudest frame. Two clips can have the same profiles even when events occur in a different order.

Each profile contains integers that sum to 10,000. For each bin, take the smaller of the two clips’ values. Add the minima, divide by 100 and round to a whole percentage. Average the two rounded percentages and round again. For **Wind chime**, 79% and 86% give 82.5, which rounds to **83**.

[compare.js](site/compare.js) plots both clips on the same scales. The hatched area after a short clip contributes nothing to the calculations.

| View | What it shows |
| --- | --- |
| Waveform | Minimum and maximum amplitude for each 400 samples (12.5 ms at 32 kHz). |
| Spectrogram | A short-time Fourier transform with a 1,024-sample Hann window and a 400-sample hop. Each column takes the maximum amplitude over two successive frames in each of 48 logarithmic bands from 62.5 Hz to 16 kHz. Brighter colors indicate stronger signals, from −85 to −15 dB relative to unit amplitude. Catalog images use 64 colors. The web app interpolates colors for microphone input. |
| Frequency distribution | Energy shares below 250 Hz, from 250 Hz to below 2 kHz, and at or above 2 kHz. These three totals cannot reconstruct the 25-band score. |

Playback gain is independent of search and visualization. The player turns down louder catalog clips toward −24 LUFS. For web microphone playback, gain is capped at +24 dB and peak amplitude at 0.84. Perceived volume still varies with the sound and playback device.

## Runtime and privacy

| | Web | Android v1.0.0 |
| --- | --- | --- |
| Inference | JavaScript worker running LiteRT.js with WebAssembly | Kotlin and Jetpack Compose app running LiteRT 1.4.1 in a separate process |
| Assets | GitHub Pages serves the model, indexes, plots and audio on demand | The APK includes the model and recordings. Search works offline without internet permission. |
| Recording | Stops and discards an in-progress recording when the page becomes hidden | Cancels recording when the activity pauses |
| Saved state | [Preferences and history](site/shelf.js), [language](site/language.js), favorites and the IDs of up to 30 recently played clips. Listen pairs stay in the current tab. | See the [Android privacy policy](https://github.com/nha6ki/Nitaoto-Android/blob/main/PRIVACY.md). |

Both apps analyze microphone recordings in memory. Neither uploads or permanently stores the recording or its features. Microphones and device audio processing can affect the results.

## Building the web catalog

The [local build](README.md#run-locally) and [GitHub Actions workflow](.github/workflows/static.yml) use the same checks.

1. [build_search.py](build_search.py) verifies the Android release APK and version 2.6.0 of `@litertjs/core` and `@litertjs/wasm-utils` against pinned SHA-256 hashes.
2. It joins `catalog20.tsv` and `matches.tsv` by clip ID and reorders the vectors for the web catalog. Each index contains 2,594 × 1,024 bytes (**2,656,256 bytes**). Three suggestions per clip give **7,782 directed links**.
3. It writes the audio, credits, model, plots, indexes and [web interface](site/) to `public/`. Visitors never need to download the APK.
4. [check_search.cjs](check_search.cjs) checks counts, references, rankings and scores before Pages publishes `public/`.

When updating the APK, review its URL and hash, the initial pairs, [added IDs](site/added.txt), [illustration mappings](site/sound-art.js), test expectations, counts and README examples. Preserve clip IDs so saved favorites and history still point to the right sounds. Keep the original evaluation population and results in the historical tables.

## Credits and licenses

The [recording credits](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-Credits.html) list the original titles, creators, sources and terms for all 2,594 clips. The catalog contains 1,340 CC0 recordings, 743 under CC BY 3.0, 485 under CC BY 4.0 and 26 in the public domain. See the [model notes](https://nha6ki.github.io/Nitaoto/YAMNet.txt) and [Apache License 2.0](https://nha6ki.github.io/Nitaoto/Apache-2.0.txt) for YAMNet.
