# How Nitaoto finds similar sounds

[README](README.md) · [Search evaluation](EVALUATION.md) · [Android release](https://github.com/nha6ki/Nitaoto-Android) · [日本語](#日本語)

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

---

## 日本語

[English](#how-nitaoto-finds-similar-sounds) · [README](README.ja.md) · [方式の選定と比較実験](EVALUATION.md#日本語) · [Android版](https://github.com/nha6ki/Nitaoto-Android/blob/main/README.ja.md)

Web版とAndroid版1.0.0は、1,530種類・2,594件の収録音と検索の基本方式を共有しています。以下のソースへのリンクはWeb版の実装です。

### 候補の順番と点数が一致しない理由

Nitaotoでは、**聴いてみる音を選ぶ処理**と、**選んだ2つの音の共通点を示す処理**を分けています。

| 場面 | 候補の選び方 | 画面の点数 |
| --- | --- | --- |
| ホームで録音 | 通常はYAMNetで特徴が近い上位5種類 | 特徴ベクトルのコサイン類似度を100倍して四捨五入 |
| ホームでモデルを使えないとき | 音域と強弱の分布が近い上位5種類 | 音域と強弱の重なり |
| 音の一覧 → 似た音を探す | YAMNetで事前に求めた上位3種類 | 音域と強弱の重なり |
| 聴き比べ | 初期の組と全体のシャッフルには一覧の候補を使用。「Bだけシャッフル」はAを固定し、音域と強弱が近い上位8種類のうち、現在のBと異なる種類から無作為に選択。可能なら直前の種類も除外 | 音域と強弱の重なり |

たとえば[雨の録音](https://nha6ki.github.io/Nitaoto/sounds.html#clip-fs270918)から「似た音を探す」を開くと、候補は「雨が池に落ちる音」「竹林のざわめき」「風鈴」の順です。聴き比べの点数は順に46点、77点、83点です。モデルが捉えた特徴の近さと、音域・強弱の分布の近さでは順序が入れ替わります。

収録音同士を結び付けるときは、Aと同じ種類や、表記を整えた録音者名が同じものを除きます。マイク録音の検索では音の種類は未知なので、入力の種類や録音者による除外は行いません。いずれも同一種類からは最も近い1件を残します。

### 録音から候補表示まで

#### 1. 音声を取り込む

Web版は「録音を始める」などの操作を受けて `getUserMedia` を呼びます。モノラルを指定し、エコー除去、ノイズ抑制、自動ゲイン調整の無効化を要求します。端末やブラウザによって指定どおりにならない場合があります。

[home.js](site/home.js) と [capture.js](site/capture.js) が音を取り込みます。通常はAudioWorkletを使い、利用できない場合はScriptProcessorに切り替えます。OfflineAudioContextで32 kHzに変換し、モノラルの16ビットPCMにします。長さは0.5〜5秒です。

#### 2. 音が目立つ区間を選ぶ

[analysis.js](site/analysis.js) の `power` と `span` が25ミリ秒ごとの平均二乗振幅を調べます。振幅の最大値と最小値の差が64未満、または最も強い区間の実効値が32未満なら、録り直しを案内します。いずれも16ビットPCMの値です。

1. 1.5秒以上の録音では、各区間の平均二乗振幅の20パーセンタイル付近を背景の強さと見積もります。ピークが背景の6倍に満たない場合は全体を使います。
2. 背景の5倍、ピークの0.3%、1,024のうち最大の値をしきい値にします。しきい値を下回る時間が0.8秒以上続いたら別のまとまりとし、しきい値以上の区間で背景を差し引いたエネルギーの合計が最大のまとまりを選びます。
3. 前後に最大75ミリ秒を加え、必要なら1秒まで広げます。短縮できる時間が0.5秒未満なら全体を使います。

短い音の前後に長い無音や環境音が入ると、録音全体の特徴が背景に引き寄せられます。区間の選択はその影響を抑えます。一方、大きな物音が意図した音より目立つと、そちらが選ばれる場合があります。「全体で探す」で同じ録音を使い直せます。

#### 3. YAMNetで特徴を取り出す

[analysis.js](site/analysis.js) の `prepare`、`encode`、`cosine` が検索を担当します。

- 33タップのローパスフィルターを通し、16 kHzに変換します。直流成分を除き、実効値0.08とピーク0.97の両方を超えないように倍率を決めます。
- 15,600サンプル（0.975秒）の窓を7,680サンプル（0.48秒）ずつ進めます。最後の窓は末尾に合わせ、窓より短い入力は末尾にゼロを補います。
- 各窓でYAMNetの中間出力から1,024次元の特徴を得ます。元モデルの出力をテンソル120から115に変更しました。学習済みの重みは変更していません。分類ラベルを使わず、収録音と同じ座標系で比較できます。
- 符号付き8ビットの出力に128を加え、成分ごとに全窓の値を足します。最大成分が255になるように比例変換し、8ビット整数に丸めます。比例変換の前に窓数で割ってもベクトルの向きは同じです。窓同士を時刻順に照合する処理はありません。

問い合わせを **q**、収録音を **x** とすると、コサイン類似度は両者の内積を、それぞれの長さの積で割った値です。収録音の特徴は事前に計算してあるため、利用時にモデルへ通すのはマイク録音だけです。

#### 4. 雑音を考慮し、種類ごとに順位を付ける

初期設定では「周囲の雑音を考慮する」がオンです。このときは、収録音にピンクノイズを加えた特徴 **x′** も使います。信号対雑音比（SNR）は8 dBです。各録音で `max(cos(q, x), cos(q, x′))` を採用します。マイク録音から雑音を取り除く処理は行いません。静かな環境での得失は[比較実験](EVALUATION.md#日本語)にまとめています。

Web版は丸める前の値の降順、同点なら録音IDの昇順で並べ、各種類の先頭だけを残します。

#### 注意を促す条件

音の変化が乏しいときは、まず録音の確認を促し、「参考候補を見る」を押すと候補を表示します。1位と50位の差が小さいだけなら、候補を表示したまま注意を促します。いずれにも当てはまらず録音が2秒未満のときは、もう少し長く録音するよう案内します。

<details>
<summary>Web版で注意を促す条件</summary>

- YAMNetで検索したとき、種類ごとの順位で1位の類似度を s、1位と50位の差を g とします。雑音を考慮するときは `g < 0.0968`、考慮しないときは `s + 4g < 1.3113` を順位差の判定に使います。画面用に100倍する前の値です。
- 25ミリ秒ごとに振幅の分散と隣接サンプル間の差の二乗平均を求めます。それぞれの90パーセンタイルと10パーセンタイルの比を p、q とし、`(p < 2 かつ q < 1.5) または (p < 4 かつ q < 1.23)` なら変化が乏しいと判定します。

</details>

### 聴き比べの点数とグラフ

[search.js](site/search.js) が点数を求め、[compare.js](site/compare.js) が2つの音を同じ尺度で描画します。音域の分布には25帯域のエネルギー比、強弱の分布には25ミリ秒ごとの強さを最大値から5 dB刻みで12段階に分けた時間比を使います。

各分布は合計10,000の整数で表します。AとBの対応する区分ごとに小さい方を足し、100で割って四捨五入すると、重なりが百分率で得られます。音域と強弱の2つの百分率を平均し、もう一度四捨五入して点数にします。たとえば「雨」と「竹林のざわめき」は音域58%、強弱96%で77点です。「雨」と「風鈴」は音域79%、強弱86%で、平均の82.5を四捨五入して83点になります。分布が同じなら音の順番が違っても同じ点数になります。

| 表示 | 変換方法 |
| --- | --- |
| 波形 | 32 kHzの音を400サンプル（12.5ミリ秒）ずつ区切り、最小値から最大値までを描画 |
| スペクトログラム | 1,024サンプルのハン窓を400サンプルずつずらして短時間フーリエ変換。62.5 Hz〜16 kHzを対数目盛りで48帯域に分け、隣り合う2区間の最大振幅を帯域ごとに取得。振幅1を0 dBとして−85〜−15 dBを色で表示。収録音の画像は64色。Web版のマイク録音では色を補間 |
| 音域の割合 | 周波数成分の振幅を二乗し、250 Hz未満、250 Hz以上2 kHz未満、2 kHz以上の3区分で合計。全体に対する割合を表示 |

3区分のグラフは25帯域の点数計算より粗いため、グラフの割合だけでは点数を再計算できません。短い音の末尾に表示する斜線部分も集計には含めません。

再生時は−24 LUFSを目安に大きい収録音を下げます。Web版のマイク録音では増幅を最大24 dB、ピークを0.84に制限します。再生音量の補正は検索やグラフの計算に影響しません。聞こえる大きさには音色や再生機器による差が残ります。

### 実行環境とデータの扱い

| 項目 | Web版 | Android版1.0.0 |
| --- | --- | --- |
| 画面と推論 | JavaScript。Web Worker上でLiteRT.jsとWebAssemblyを使用 | KotlinとJetpack Compose。専用プロセスでLiteRT 1.4.1を使用 |
| 配布 | GitHub Pages。モデル、特徴量、グラフ、再生する収録音を必要に応じて同じサイトから取得 | APKにモデルと収録音を同梱。インターネット権限を要求せず、オフラインで検索可能 |
| 録音 | ブラウザ内のメモリで解析。録音中にページが非表示になると中止 | 端末内のメモリで解析。録音中に画面が一時停止すると中止 |
| 永続データ | [shelf.js](site/shelf.js) でお気に入り、最大30件の探索履歴、配色、履歴設定を管理。[表示言語](site/language.js)もブラウザに保存。聴き比べの組はタブ内で保持 | [プライバシーポリシー](https://github.com/nha6ki/Nitaoto-Android/blob/main/PRIVACY.md)を参照 |

両版とも録音とその特徴量を外部へ送信せず、永続保存もしません。マイクや音声処理の差により、同じ場所で録音しても順位や点数が異なることがあります。

Web版で雑音用の特徴量だけを取得できなければ、通常の特徴量で検索します。モデル推論に失敗した場合は、音域と強弱の分布が得られていればその点数で検索し、画面にも切り替えを表示します。

### ビルドとカタログ更新

[ローカル実行手順](README.ja.md#手元で実行する)と[GitHub Actions](.github/workflows/static.yml)は同じビルドと検査を使います。

1. [build_search.py](build_search.py) がAndroid版の公開APKと `@litertjs/core`、`@litertjs/wasm-utils` 2.6.0を取得し、固定したSHA-256と照合します。
2. APKの `catalog20.tsv` と `matches.tsv` を録音IDで対応付け、Webの表示順に特徴量を並べます。2,594件 × 1,024次元で、通常用と雑音用の特徴量は各2,656,256バイトです。一覧の候補は各3件、合計7,782件です。
3. 音源、出典、モデル、グラフ、検索データを [site/](site/) の画面と合わせ、`public/` に出力します。ブラウザがAPKを取得する必要はありません。
4. [check_search.cjs](check_search.cjs) で件数、参照先、候補、スコアなどを検査します。GitHub Pagesへ配信するのは `public/` のみです。

**更新時の確認事項**　新しいAPKのURLとハッシュ、初期の組、[旧Web版から追加した録音ID](site/added.txt)、[イラストの対応](site/sound-art.js)、検査の期待値を確認します。保存済みのお気に入りや履歴のため、既存の録音IDを別の音に使い回さないでください。件数、READMEの実例、画面例の更新も確認します。過去の実験の母集団と結果は当時の値を残します。

### 出典と利用条件

[録音別の出典と利用条件](https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-Credits.html)には、原題、名義、配布元とライセンスが掲載されています。収録音の内訳はCC0が1,340件、CC BY 3.0が743件、CC BY 4.0が485件、パブリックドメインが26件です。

モデルの出典、変更箇所、ライセンスは [YAMNet.txt](https://nha6ki.github.io/Nitaoto/YAMNet.txt) と [Apache-2.0.txt](https://nha6ki.github.io/Nitaoto/Apache-2.0.txt) を参照してください。
