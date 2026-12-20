# Evaluating audio similarity search

<a name="日本語"></a>

**English** · [日本語](EVALUATION.ja.md)

[README](README.md) · [Web implementation](TECHNICAL.md) · [Per-query ranks](evaluation-clean.csv)

## Three methods on original recordings

We asked whether the five highest-ranked sound types included the query type under another recordist name. The development catalog contained 2,698 clips across 1,260 types. Among 208 types with multiple credits, 69 types (562 queries) were used for selection and 139 types (1,080 queries) for evaluation. We excluded all recordings with the same credited name as the query recording, retained the best clip per type, and averaged hit rates equally across types.

| Representation | Dimensions | Selection | Evaluation |
|---|---:|---:|---:|
| MFCC | 40 | 13.94% | 14.44% |
| LogMel | 128 | 8.85% | 11.30% |
| YAMNet | 1,024 | 36.73% | **43.17%** |

All methods share YAMNet’s internal 96-frame, 64-band log-mel representation, including repeated frames and padding. We computed means and standard deviations of orthonormal DCT-II coefficients 1–20 for MFCC and of the 64 bands for LogMel. Both were standardized per dimension across the search catalog. YAMNet used summed learned embeddings and 8-bit storage. All methods used cosine similarity.

YAMNet found the query type in 603 of 1,080 trials (55.83% when weighting recordings equally). The type-weighted differences were +28.74 percentage points over MFCC [23.68, 33.99] and +31.88 over LogMel [26.69, 37.24]. Differences use unrounded rates. The individual 95% intervals use paired resampling of types (10,000 draws, seed 624, percentile method, no multiplicity adjustment). This comparison reuses earlier queries and measures complete pipelines. It does not measure identification accuracy on phones or perceived resemblance.

## Release catalog check

Of the 2,594 clips in the release catalog, 1,245 across 183 types had a same-type match under another recordist name. For each query, we excluded every clip credited to the same recordist name, including the query itself, from the original-audio index. We kept clips of the same sound type under other names. A live microphone search uses the full index without filtering by recordist name. Catalog and Listen deliberately exclude that type. Full recordings yielded 612 top-five hits and a type-weighted rate of 35.74%. We substituted the suggested excerpt for the full recording in all 756 cases where one was available. This gained 50 hits and lost 55, for 607 hits and a type-weighted rate of 36.04%. The type-weighted difference was +0.29 points after rounding the difference (95% paired bootstrap interval across types, −1.42 to +2.00 points, 10,000 draws, seed 1214). There was no clear overall gain, so segment search is optional. The effect of letting listeners decide which segments to use remains unknown. The two evaluations overlap by 797 queries and should not be pooled.

## Reproduce the results

The CSV reports the first rank of the query type in the three-method comparison. Both ID columns restart in each split. To reproduce the intervals, sort types by numeric ID before drawing indices with NumPy’s default_rng(624). Count ranks up to five as hits and average by type. See the [archived nine-method study](https://github.com/nha6ki/Nitaoto/blob/36de6838abf9b223104f8c76de63fd0bc1910548/EVALUATION.md) and [historical data](evaluation.csv) for earlier experiments with background noise and automatic selection.

```python
import csv
from collections import defaultdict
from statistics import mean

with open("evaluation-clean.csv", encoding="utf-8") as stream:
    rows = list(csv.DictReader(stream))
for split in ("dev", "test"):
    for method in ("MFCC", "LogMel", "YAMNet"):
        groups = defaultdict(list)
        for row in rows:
            if row["split"] == split:
                groups[row["type_id"]].append(int(row[method]) <= 5)
        print(split, method, f"{mean(map(mean, groups.values())):.2%}")
```
