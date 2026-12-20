# How Nitaoto finds similar sounds

<a name="日本語"></a>

**English** · [日本語](TECHNICAL.ja.md)

[README](README.md) · [Search evaluation](EVALUATION.md) · [Android release](https://github.com/nha6ki/Nitaoto-Android)

The web app and [Android v1.1.0](https://github.com/nha6ki/Nitaoto-Android/releases/tag/v1.1.0) use the same YAMNet model, search index and scoring rules on Home, Listen and Catalog. See [how Nitaoto ranks matches](https://nha6ki.github.io/projects/nitaoto/#how-nitaoto-finds-similar-sounds) for an example.

<a id="scores"></a>

## What a score means

For two nonzero vectors, the score is `100 × dot(x, y) / sqrt(dot(x, x) × dot(y, y))`. A high score indicates similar features. It cannot identify the source with a given probability. [Home](site/home.js) keeps the best recording of each type, sorts by unrounded similarity with clip IDs breaking exact ties, and shows the top five types. All views display one decimal place.

The [catalog](site/sounds.js) and [listening game](site/index.js) exclude the same type and recordist name as A. Names are trimmed, whitespace is collapsed and case is folded for comparison. Names alone cannot establish identity. Catalog and initial pairs use the first three matches. Shuffle B only draws from the top eight without replacement, counting the first B. The first pick in a new round avoids the last two types. Shuffle pair excludes both sound types from the previous pair. It draws an eligible type first, then a clip, then a valid B, each uniformly. This limits the advantage of types with many clips without changing their scores.

## From microphone to search

1. Ask for mono audio with echo cancellation, noise suppression and automatic gain control disabled. Browsers may override those preferences. Use AudioWorklet or a 1,024-sample ScriptProcessor. Record 0.5–5 seconds at the actual AudioContext rate. The meter shows the square root of the peak fraction in each of the last 48 blocks of 50 ms.
2. Release the microphone. A [worker](site/analysis.js) resamples to signed 16-bit mono PCM at 32 kHz using Hann-windowed sinc interpolation. At 44.1 and 48 kHz it uses 32 taps, a phase step of 1/320 and a 15.36 kHz cutoff. Skip interpolation at 32 kHz. Reject input if every 800-sample block has a population standard deviation below 32. Align an incomplete last block to the end.
3. Search the entire recording first. Offer one optional segment for recordings of at least 1.5 s. Sort block variances and take element floor(count/5), indexed from zero, as the background. Active blocks have variance at least max(5 × background, 1,024). Split at 20 consecutive inactive blocks. Sum excess variance over active blocks, weighting the final fraction by its length. Keep the highest sum, breaking ties in favor of the earlier group. Pad by up to 75 ms per side, extend to at least one second, and offer only if this saves at least 0.5 s.
4. Use a 33-tap low-pass FIR filter, then decimate to 16 kHz. Remove the mean and apply one gain to target RMS 0.08 while limiting the sample peak to 0.97. Pad short inputs on the right after normalization. Run 15,600-sample windows every 7,680 samples, adding a final end-aligned window if necessary.
5. LiteRT.js 2.6.0 runs YAMNet in WebAssembly. Add 128 to each signed 8-bit output component, sum each of the 1,024 components across windows, scale the largest sum to 255 and round ties to even. Reject empty vectors. Compare against the original-audio index using [shared scoring code](site/features.js).

The worker has 30 seconds for analysis after a separate 45-second preparation stage. If search fails, retry or clear the recording. The app retains successful full results when a segment search fails. It never switches scoring methods. Recordings stay in memory until discarded, replaced or the user leaves Home. Static assets are fetched on demand. Audio and query features stay in the browser.

## Playback and charts

[Playback](site/playback.js) targets about −24 LUFS. K-weighted 400 ms blocks advance by 100 ms, including a final end-aligned block if needed. Apply absolute and relative gates near −70 LUFS and −10 dB. Microphone gain is limited to +24 dB and a sample peak of 0.84. Catalog playback combines track gain with the volume control via Web Audio. Keep gain out of search and chart generation.

[Charts](site/compare.js) use a shared five-second axis. The waveform shows actual extrema every 12.5 ms. For the other charts, subtract the segment mean once and use a 1,024-point symmetric Hann window every 400 samples at 32 kHz. The spectrogram maps peak amplitude over two frames to −85…−15 dB, with 48 logarithmic rows from 62.5 Hz to 16 kHz and a separate strip below 62.5 Hz. Band shares use summed energy with boundaries at 250 Hz and 2 kHz. Largest remainders bring the total to 100%. These views do not explain individual contributions to a similarity score.

## Reproducible catalog

[The builder](build_search.py) checks the Android APK and Ogg hashes, preserves clip and type IDs, and [decodes each clip once](generate.py) with libsndfile 1.2.2. It generates charts, playback levels, embeddings and all 20,752 neighbor slots from the same PCM. A versioned directory includes the runtime, ordered index, model and manifest. [Checks](check_search.cjs) verify per-ID assets and independently rank all pairs before Pages deployment. See the [build instructions](README.md#run-locally).

The web build reads the original audio and model from the pinned v1.0.0 APK. For v1.1.0, we compared the signed APK with the generated web data. The model and index matched byte for byte. We also matched all 2,594 clips by ID, including their audio, labels, attribution, playback levels and charts, and independently reproduced the order of all 20,752 suggestions. Microphones and audio processing can still vary by device.

## Credits and licenses

The [recording credits](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.1.0/Nitaoto-Credits.html) list the original titles, creators, sources and terms for all 2,594 clips. The catalog contains 1,340 CC0 recordings, 743 under CC BY 3.0, 485 under CC BY 4.0 and 26 in the public domain. See the [model notes](https://nha6ki.github.io/Nitaoto/YAMNet.txt) and [Apache License 2.0](https://nha6ki.github.io/Nitaoto/Apache-2.0.txt) for YAMNet.
