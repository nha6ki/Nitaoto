"""Build a versioned Web release using verified Android source audio."""

import base64
import os
import multiprocessing as mp
import generate
from generate import check, sha
import hashlib
import json
import re
import shutil
import sys
import tarfile
import tempfile
import urllib.request
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "site"
OUT = ROOT / "public"
APK = "https://github.com/nha6ki/Nitaoto-Android/releases/download/v1.0.0/Nitaoto-1.0.0.apk"
SHA256 = "e9a20ffcad2aaf4e827f0bb374cb8e73401339e99f2e5d30d1453c07369057e5"
# Android sharedPack: PairShuffle.draw(emptySet(), 6, Random(17)).
INITIAL = "soc573 fs595041 fs164158 fs4206 fs187563 fs233389 fs407193 fs321951 fs21560 fs55380 fs105264 fs238853".split()


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def bars(wave):
    data = memoryview(base64.b64decode(wave)).cast("b")
    count = min(112, len(data) // 2)

    def height(i):
        v = data[
            2 * (i * len(data) // (2 * count)) : 2
            * ((i + 1) * len(data) // (2 * count))
        ]
        return max(2, round((max(v) - min(v)) * 60 / 254))

    return base64.b64encode(bytes(map(height, range(count)))).decode()


def runtime(out):
    # Keep the browser entirely on the Pages origin. No third-party runtime requests.
    hashes = {
        "core": "93293a3b6c9413e5023bc7713a7e7c3d06a4db8b07001580dfcd390e72b4942a",
        "wasm-utils": "932c3f440332f87eef12cda562f96eb516bae46aea91d537519e0d4206611211",
    }
    dest = out / "litert"
    dest.mkdir()
    for name, digest in hashes.items():
        archive = out.parent / (name + ".tgz")
        url = f"https://registry.npmjs.org/@litertjs/{name}/-/{name}-2.6.0.tgz"
        with (
            urllib.request.urlopen(url, timeout=90) as response,
            archive.open("wb") as fh,
        ):
            shutil.copyfileobj(response, fh)
        check(hashlib.sha256(archive.read_bytes()).hexdigest() == digest, name)
        with tarfile.open(archive, "r:gz") as tg:
            js = tg.extractfile("package/dist/index.js").read().decode()
            if name == "core":
                js = (
                    "// Nitaoto: resolve the bundled wasm-utils locally.\n"
                    + js.replace("@litertjs/wasm-utils", "./wasm-utils.js")
                )
                for variant in ("", "_compat"):
                    for ext in ("js", "wasm"):
                        file = f"litert_wasm{variant}_internal.{ext}"
                        (out / file).write_bytes(
                            tg.extractfile("package/wasm/" + file).read()
                        )
            (dest / (name + ".js")).write_text(js)


def build(apk, out):
    check(
        hashlib.sha256(apk.read_bytes()).hexdigest() == SHA256, "Unexpected APK digest"
    )
    new = set((SOURCE / "added.txt").read_text().split())
    for sub in ("audio", "plots"):
        (out / sub).mkdir()
    with ZipFile(apk) as z:

        def table(name):
            return [
                l.split("\t")
                for l in z.read(f"assets/{name}.tsv").decode().splitlines()
            ]

        def index(name):
            items = table(name)
            mapping = {k: rest for k, *rest in items}
            check(len(items) == len(mapping), "Duplicate ID in " + name)
            return mapping

        sounds = index("matches")
        links = index("links")
        credits = index("credits")
        levels = index("loudness")
        notes = defaultdict(list)
        for k, role, text in table("attribution"):
            notes[k].append([role, text])
        check(
            sounds.keys() == links.keys() == credits.keys() == levels.keys(),
            "Recording IDs",
        )
        check(
            notes.keys() <= sounds.keys() and new <= sounds.keys(), "Unknown recording"
        )
        types = table("catalog20")
        check(len(set(r[0] for r in types)) == len(types) == 1530, "Type IDs")
        catalog = []
        seen = set()
        for (
            label,
            name,
            ja,
            en,
            code,
            parent,
            parent_en,
            family,
            family_en,
            keywords,
            members,
        ) in types:
            check(1 <= len(members.split()) <= 15, label)
            for k in members.split():
                check(re.fullmatch(r"(fs|wm|np|soc)[0-9]+", k), k)
                check(k not in seen, "Duplicate member " + k)
                seen.add(k)
                source_name, _, path, _, _, artist, *_ = sounds[k]
                digest = links[k][1]
                kind, title, creator, url, lic, terms = credits[k]
                check(
                    source_name == name
                    and path in (f"review/{k}.ogg", f"match/{k}.ogg"),
                    k,
                )
                check(url.startswith("https://") and terms.startswith("https://"), k)
                buf = z.read("assets/" + path)
                check(sha(buf) == digest, "Audio mismatch " + k)
                src = f"audio/{k}.ogg"
                (out / src).write_bytes(buf)
                catalog.append(
                    dict(
                        clip_id=k,
                        label_id=label,
                        ja=ja,
                        en=en,
                        family=family,
                        parent=parent,
                        familyEn=family_en,
                        parentEn=parent_en,
                        keywords=" ".join((name, keywords, parent_en, family_en)),
                        added=k in new,
                        artist=" ".join(artist.split()).casefold(),
                        src=src + "?v=" + digest[:16],
                        title=title,
                        creator=creator,
                        source_url=url,
                        source=kind,
                        license=lic,
                        license_url=terms,
                        notes=notes[k],
                    )
                )
        ids = [r["clip_id"] for r in catalog]
        (out / "yamnet-embedding.tflite").write_bytes(
            z.read("assets/yamnet-embedding.tflite")
        )
        for file in ("Apache-2.0.txt", "YAMNet.txt"):
            (out / file).write_bytes(z.read("assets/notices/" + file))
    check(seen == sounds.keys() and len(ids) == 2594, "Catalog membership")
    check(len({r[1] for r in links.values()}) == len(ids), "Duplicate audio")
    by_id = {row["clip_id"]: row for row in catalog}
    plots, vectors, manifest = defaultdict(dict), {}, {}
    for k, pcm, vector, level, chart in produce(out, ids):
        check(k not in vectors and -24 <= level <= 0, k)
        vectors[k] = vector
        plots[k[-2:]][k] = chart
        by_id[k].update(
            seconds=f"{chart[0] / 32000:.2f}", wave=bars(chart[1]), lufs=level
        )
        manifest[k] = [
            links[k][1],
            pcm,
            chart[0],
            sha(vector),
            sha(encode(chart).encode()),
        ]
    generate.rank(catalog, vectors)
    for a, b in zip(INITIAL[::2], INITIAL[1::2]):
        check(b in by_id[a]["near"][:3], "Initial pair " + a)

    data = b"".join(vectors[k].tobytes() for k in ids)
    (out / "yamnet-u8.bin").write_bytes(data)
    for k, chunk in plots.items():
        (out / "plots" / (k + ".json")).write_text(encode(chunk))
    for row in catalog:
        manifest[row["clip_id"]].append(sha(encode(row).encode()))
    settings = sha(Path(generate.__file__).read_bytes() + Path(__file__).read_bytes())
    meta = dict(
        schema=2,
        recordings=len(ids),
        types=len(types),
        decoder="libsndfile-1.2.2",
        pcm="mono 32000 s16le ties-even",
        source=SHA256,
        settings=settings,
        order=sha(encode(ids).encode()),
        model=generate.MODEL_SHA,
        index=sha(data),
        records=manifest,
    )
    raw = encode(meta)
    (out / "manifest.json").write_text(raw)
    release = (
        "data-"
        + sha(
            raw.encode()
            + b"".join(p.read_bytes() for p in sorted(SOURCE.iterdir()) if p.is_file())
        )[:16]
    )
    (out / "catalog.js").write_text(
        "const catalogVersion="
        + encode(release)
        + ",rows="
        + encode(catalog)
        + ",initialIds="
        + encode(INITIAL)
        + ";\n"
    )
    runtime(out)
    catalog_hash = base64.b64encode(
        hashlib.sha256((out / "catalog.js").read_bytes()).digest()
    ).decode()
    # All executable and dynamic resources share one immutable path per build.
    replacements = {
        "__CATALOG__": catalog_hash,
        "__PLOTS__": encode(
            {
                p.stem: sha(p.read_bytes())
                for p in sorted((out / "plots").glob("*.json"))
            }
        ),
        "__IDS__": encode(ids),
        "__NEW__": str(len(new)),
        "__COUNT__": f"{len(types):,}種類・{len(ids):,}件の録音",
        "__PACK__": release,
        "__INDEX__": meta["index"],
        "__MODEL__": meta["model"],
    }
    for path in sorted(SOURCE.iterdir()):
        if path.suffix not in {".js", ".css", ".html", ".svg"}:
            continue
        text = path.read_text()
        for key, value in replacements.items():
            text = text.replace(key, value)
        if path.suffix == ".html":
            text = re.sub(
                r'((?:href|src)=")([\w-]+\.(?:js|css))"', rf'\g<1>{release}/\2"', text
            )
            text = text.replace(
                f'src="{release}/catalog.js"',
                f'src="{release}/catalog.js" integrity="sha256-{catalog_hash}"',
            )
        (out / path.name).write_text(text)
    folder = out / release
    folder.mkdir()
    for path in list(out.iterdir()):
        if path.name not in (release, "audio") and path.suffix not in (".html", ".txt"):
            path.rename(folder / path.name)
    print(replacements["__COUNT__"], release, meta["index"], flush=True)


def produce(out, ids):
    model = out / "yamnet-embedding.tflite"
    generate.check_environment(model)
    with mp.Pool(
        min(os.cpu_count() or 1, 4), initializer=generate.init, initargs=(model,)
    ) as pool:
        yield from pool.imap(
            generate.extract, (out / "audio" / (k + ".ogg") for k in ids), chunksize=4
        )


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        if len(sys.argv) == 2:
            apk = Path(sys.argv[1])
        else:
            apk = Path(tmp) / "release.apk"
            with (
                urllib.request.urlopen(APK, timeout=120) as response,
                apk.open("wb") as fh,
            ):
                shutil.copyfileobj(response, fh)
        dest = Path(tmp) / "public"
        dest.mkdir()
        build(apk, dest)
        if OUT.exists():
            if not ((OUT / "index.html").is_file() and (OUT / "audio").is_dir()):
                raise ValueError("Unrecognized public directory")
            shutil.rmtree(OUT)
        dest.rename(OUT)
