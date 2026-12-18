# Evaluating audio similarity search

<a name="日本語"></a>

**English** · [日本語](EVALUATION.ja.md)

[README](README.md) · [How the app works](TECHNICAL.md) · [Interactive results](https://nha6ki.github.io/projects/nitaoto/evaluation/) · [Data](evaluation.csv) · [Reproduce the results](#reproduce-the-results)

**Why did Nitaoto choose YAMNet?** In a comparison of nine methods, YAMNet alone had the best development score when we gave extra weight to the hardest condition for each method. On the test set, its average top-5 hit rate was **31.06%**, compared with **8.44%** for frequency and loudness overlap and **30.96%** for a 90/10 blend of the two. The blend offered no clear gain to justify a second scoring method for microphone search.

These figures describe a **development experiment with catalog recordings**. They do not measure how often the released app identifies a sound recorded on a phone or how closely the results match a listener’s judgment.

## What counted as a hit?

Rain and rustling bamboo can sound alike. There is no single correct answer to the question “What sounds like rain?” For a repeatable comparison, we asked a narrower question. **Did the top five distinct sound types include a recording of the same sound type credited to a different name?**

| Role | Sound types | Recordings | Use |
| --- | ---: | ---: | --- |
| Development catalog | 1,260 | 2,698 | Fixed search pool for every method |
| Development queries (`dev`) | 69 | 562 | Choose methods and settings |
| Test queries (`test`) | 139 | 1,080 | Compare results after selection |
| Release catalog | 1,530 | 2,594 | Web and Android v1.0.0, excluded from these calculations |

- **Split by sound type.** The two query sets came from the development catalog. We found 208 types with at least two distinct recordist names, sorted the types by the SHA-256 hash of their IDs and assigned the first third to development and the rest to testing. The query sets share no types.
- **Filter each search.** For each original or modified query, we removed every candidate with the same recordist name after normalizing case and whitespace. This also removed the source recording. Aliases can escape this filter, and a recordist can appear in both splits.
- **Give each type equal weight.** Within each condition, divide hits by trials for each type, then average those rates. Average the condition rates with equal weight. A type with 15 clips counts as much as one with two. Silent or insufficient inputs that failed to produce results count as misses.

## 1. Choosing a search method

The main comparison used five versions of each source recording. That gives **5,400 test queries from 1,080 recordings**. The five versions of each clip are related, so these are not 5,400 independent recordings.

| CSV condition | Query |
| --- | --- |
| `clean` | Original recording |
| `center1s` | Up to one second from the center |
| `pink10` | Original with pink noise at a 10 dB signal-to-noise ratio (SNR) |
| `bandlimited` | Audio restricted to 170–5,000 Hz |
| `center1s_pink5` | Center excerpt with pink noise at 5 dB SNR |

A lower SNR means stronger noise relative to the target. We recorded `gain-18` (volume reduced by 18 dB) separately and excluded it from the five-condition comparison to avoid giving near-original audio extra weight.

The **selection score** was `0.7 × dev mean + 0.3 × lowest dev condition rate`, with rates expressed as percentages. This rewarded methods that held up under their weakest condition. The rule favored a single method if it came within one point of the best score. Only development results entered the decision.

| Method | Dev mean (%) | Dev minimum (%) | Selection score | Test mean (%) |
| --- | ---: | ---: | ---: | ---: |
| Frequency and loudness overlap (S05) | 9.563 | 5.192 | 8.252 | 8.439 |
| MFCC | 8.884 | 3.221 | 7.185 | 8.753 |
| LogMel | 6.450 | 1.166 | 4.865 | 6.485 |
| **YAMNet** | 27.389 | **12.552** | **22.938** | **31.061** |
| 90% YAMNet + 10% S05 | **27.472** | 11.889 | 22.797 | 30.961 |
| 75% YAMNet + 25% S05 | 26.789 | 10.419 | 21.878 | 30.529 |
| 50% YAMNet + 50% S05 | 24.143 | 9.647 | 19.794 | 27.151 |
| 75% YAMNet + 25% MFCC | 25.982 | 10.014 | 21.191 | 29.472 |
| 75% YAMNet + 25% LogMel | 24.853 | 9.080 | 20.121 | 28.117 |

**S05** compares [two distributions](TECHNICAL.md#scores). **MFCC** summarizes timbre using the means and standard deviations of mel-frequency cepstral coefficients (40 values). **LogMel** summarizes log-mel energy by band and its variation over four time segments (384 values). Both MFCC and LogMel used catalog-wide statistics for standardization. **YAMNet** uses cosine similarity between 1,024-dimensional embeddings from a pretrained model. Blends combine similarity scores using the weights shown above.

The 90/10 blend had the highest development mean. YAMNet alone did better in its weakest condition and won on the selection score. On the test set, YAMNet led S05 by **22.62 percentage points** (95% confidence interval, +18.79 to +26.44). Its lead over the 90/10 blend was **0.10 points** (−0.63 to +0.85). The latter interval includes zero, so the data are consistent with a small advantage for either method.

<a id="noise"></a>

## 2. Searching in background noise

We compared 13 configurations on the development set. The chosen configuration compares each query with two versions of each catalog clip — the original and a copy mixed with pink noise at 8 dB SNR. It keeps the higher cosine similarity. The **8 dB** setting applies to the catalog copy. The test queries below use other noise levels.

| Test queries | Original index only | Both indexes | Change (percentage points) | 95% interval for change |
| --- | ---: | ---: | ---: | ---: |
| Mean of four noisy conditions | 19.49% | 27.91% | +8.42 | +6.03 to +11.00 |
| Original recordings | 43.17% | 42.08% | −1.09 | −2.25 to −0.13 |

The four conditions were `pink10`, `center1s_pink5`, white noise at 10 dB (`white10`) and simulated fan noise at 5 dB (`fan5`, low-frequency noise plus a 120 Hz tone). The gain on noisy queries came with a small loss on original recordings. **Account for background noise** defaults to on, and listeners can turn it off.

## 3. Finding a brief sound in a longer recording

With noise handling enabled, we compared the full input with an automatically selected segment containing the strongest group of active frames. We constructed five-second queries using the highest-energy excerpt of the requested length from each source, limited by the source duration.

| CSV condition | Target sound | Background |
| --- | --- | --- |
| `silence_600` | 0.6 s | Silence |
| `pink_1000` | 1.0 s | Pink noise, 10 dB SNR |
| `fan_1600` | 1.6 s | Simulated fan, 5 dB SNR |
| `room_1000` | 1.0 s | Recorded ambience, 5 dB SNR |
| `twice_400` | 0.4 s twice | Pink noise, 10 dB SNR |

| Test queries | Full input | Automatic selection | Change (percentage points) | 95% interval for change |
| --- | ---: | ---: | ---: | ---: |
| Mean of five brief-sound conditions | 5.04% | 24.47% | +19.43 | +16.22 to +22.69 |
| Mean of `clean`, `pink10` and `fan5` | 32.95% | 33.92% | +0.98 | −0.05 to +2.03 |

Changes use unrounded rates, which explains why subtracting the last two displayed percentages gives 0.97 points. The large gain on brief sounds led us to enable automatic selection. A louder distraction can still draw the search away from the intended sound, so listeners can choose **Use full recording**.

## 4. What does a score of 95 mean?

Across the eight conditions in section 3, with noise handling and automatic selection enabled, **the top-5 hit rate was 35.69% when the first match scored at least 95 out of 100**. The displayed number measures feature similarity. Reading 95 as a 95% chance of identifying the sound would be misleading.

After weighting, **21.74%** of trials met at least one of the [warning criteria](TECHNICAL.md#warnings) for low signal variation or a narrow gap between ranks. The top-5 hit rate was **9.84%** for flagged queries and **33.06%** for the rest. We kept all trials in the results. A high score and a warning can occur together.

## Limits of the evidence

- The experiments reused the same test types with different conditions and baselines. Adding the gains across tables would give a misleading estimate of release performance.
- The 95% intervals use 10,000 paired bootstrap samples of sound types, keeping each type’s conditions together. The endpoints are the 2.5th and 97.5th percentiles. We made no adjustment for multiple comparisons. The intervals do not capture variation across devices or new recording environments.
- Device checks establish that recording and search work. Measuring performance on new microphone recordings or agreement with human listeners would require separate studies.

## Reproduce the results

[evaluation.csv](evaluation.csv) contains **2,221 data rows**, one per split, within-split type ID and condition. Blank cells mean the comparison was unavailable. Zero is an observed count. The CSV supports recalculating the tables and intervals. It contains no audio, recordist names or per-query rankings. Repeating feature extraction and ranking requires the original development data and software.

| Column | Meaning |
| --- | --- |
| `n` | Number of trials in the row |
| `S05` through `Y75_Mel25` | Top-5 hits for the nine methods in table order |
| `raw`, `noise` | Hits with the original index alone and with both indexes |
| `whole`, `focus` | Hits using the full recording and automatic selection |
| `warn`, `high` | Counts of flagged queries and queries with a first score of at least 95 |
| `warn_hit`, `high_hit` | Hits within those two possibly overlapping groups |

Run the Python code below from the repository root. The first block uses only the standard library. For section 4, divide each row’s numerator and denominator by `n` separately, then divide the sum of the weighted numerators by the sum of the weighted denominators. This preserves equal type and condition weights before restricting the analysis to a subgroup.

```python
import csv
from statistics import mean

with open("evaluation.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))
base = "clean center1s pink10 bandlimited center1s_pink5".split()
noisy = "pink10 center1s_pink5 white10 fan5".split()
short = "silence_600 pink_1000 fan_1600 room_1000 twice_400".split()
other = "clean pink10 fan5".split()

def rates(method, conditions, split="test"):
    return [100 * mean(int(r[method]) / int(r["n"]) for r in rows
                       if r["split"] == split and r["condition"] == c)
            for c in conditions]

methods = "S05 MFCC LogMel YAMNet Y90_S10 Y75_S25 Y50_S50 Y75_MFCC25 Y75_Mel25".split()
for method in methods:
    d = rates(method, base, "dev")
    values = mean(d), min(d), 0.7 * mean(d) + 0.3 * min(d), mean(rates(method, base))
    print(method, *(f"{x:.3f}" for x in values))

for baseline in ("S05", "Y90_S10"):
    lead = mean(rates("YAMNet", base)) - mean(rates(baseline, base))
    print("YAMNet minus", baseline, f"{lead:+.2f} pp")

for a, b, conditions in [("raw", "noise", noisy), ("raw", "noise", ["clean"]),
                          ("whole", "focus", short), ("whole", "focus", other)]:
    x, y = (mean(rates(m, conditions)) for m in (a, b))
    print(a, b, conditions, f"{x:.2f}% {y:.2f}% {y - x:+.2f} pp")

def pct(column):
    return mean(rates(column, short + other))

print("warn %", pct("warn"))
print("warn Top 5", 100 * pct("warn_hit") / pct("warn"))
print("other Top 5", 100 * (pct("focus") - pct("warn_hit")) / (100 - pct("warn")))
print("high Top 5", 100 * pct("high_hit") / pct("high"))
```

<details>
<summary>Recalculate the paired 95% confidence intervals</summary>

Run this block after the first one with NumPy installed (tested with 2.3.5). Each draw keeps all the selected conditions for a sound type together.

```python
import numpy as np

def interval(a, b, conditions, seed):
    groups = {}
    for r in rows:
        if r["split"] == "test" and r["condition"] in conditions:
            delta = 100 * (int(r[a]) - int(r[b])) / int(r["n"])
            groups.setdefault(r["type_id"], []).append(delta)
    d = np.array([mean(v) for v in groups.values()])
    rng = np.random.default_rng(seed)
    idx = rng.integers(len(d), size=(10000, len(d)))
    print(a, "minus", b, conditions, np.quantile(d[idx].mean(axis=1), [0.025, 0.975]).round(2))

interval("YAMNet", "S05", base, 624)
interval("YAMNet", "Y90_S10", base, 624)
interval("noise", "raw", noisy, 712)
interval("noise", "raw", ["clean"], 712)
interval("focus", "whole", short, 808)
interval("focus", "whole", other, 808)
```

</details>
