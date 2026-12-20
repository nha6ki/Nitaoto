# 録音検索の方式選定と比較実験

[English](EVALUATION.md) · **日本語**

[README](README.ja.md) · [Web版の処理](TECHNICAL.ja.md) · [原音の順位](evaluation-clean.csv)

## 原音での3方式比較

開発時のカタログ1,260種類・2,698録音を使い、異名義の同種音がある208種類を選定用69種類（562件）と評価用139種類（1,080件）に分けました。各入力と同じ録音者名義を検索対象から除外し、上位5種類に同種の録音が含まれればヒットとしました。各種類でヒット率を計算してから、種類を等しく平均しました。

| 特徴量 | 次元数 | 選定用 | 評価用 |
|---|---:|---:|---:|
| MFCC | 40 | 13.94% | 14.44% |
| LogMel | 128 | 8.85% | 11.30% |
| YAMNet | 1,024 | 36.73% | **43.17%** |

YAMNet内部の96フレーム×64帯域の対数メルスペクトログラムを共用し、窓の重なりとゼロ補完を保持しました。MFCCは正規直交DCT-IIの第1〜20係数、LogMelは64帯域の時間平均と標準偏差を連結し、検索先全体で次元別に標準化しました。YAMNetは学習済みの窓特徴を加算し、8ビット化しました。コサイン類似度で比較しています。

YAMNetの評価用ヒットは603/1,080件（録音単位55.83%）。種類平均の差はMFCC比+28.74ポイント［+23.68, +33.99］、LogMel比+31.88［+26.69, +37.24］です。差は丸め前に計算しました。区間は種類単位の対応付きブートストラップ（1万回、シード624、2.5・97.5百分位、多重比較未補正）です。過去の評価入力を再利用した方式全体の比較です。端末の識別精度や人の聴感を測った値ではありません。

## 公開音源の点検

元の公開索引では異名義の同種候補が残る183種類・1,245件で上位5種類に612件が入り、種類平均は35.74%でした。提案できる全件で区間を使うと607件、36.04%です。種類平均の差は+0.29ポイント［−1.42, +2.00］で、全体から区間への自動切り替えを支持する明確な改善は確認できませんでした。検証時の条件であり、利用者が選んだ場合の効果は未測定です。開発時の評価と797件が重なるため合算しません。

## 再集計と過去の資料

CSVの列は同種音が初めて現れる順位です。5以下をヒットとして種類別に平均します。旧9方式比較と雑音・自動選択の検証は[当時の資料](https://github.com/nha6ki/Nitaoto/blob/36de6838abf9b223104f8c76de63fd0bc1910548/EVALUATION.ja.md)と[旧集計表](evaluation.csv)に残しています。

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
