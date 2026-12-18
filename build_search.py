"""Build GitHub Pages directly from the verified public Android release. Python 3.10+, stdlib."""
import base64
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


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def bars(wave):
    data = memoryview(base64.b64decode(wave)).cast("b")
    count = min(112, len(data)//2)
    def height(i):
        v = data[2*(i*len(data)//(2*count)):2*((i+1)*len(data)//(2*count))]
        return max(2, round((max(v)-min(v))*60/254))
    return base64.b64encode(bytes(map(height, range(count)))).decode()


def runtime(out):
    # Keep the browser entirely on the Pages origin. No third-party runtime requests.
    hashes = {"core": "93293a3b6c9413e5023bc7713a7e7c3d06a4db8b07001580dfcd390e72b4942a",
              "wasm-utils": "932c3f440332f87eef12cda562f96eb516bae46aea91d537519e0d4206611211"}
    dest = out/"litert"
    dest.mkdir()
    for name, digest in hashes.items():
        archive = out.parent/(name+".tgz")
        url = f"https://registry.npmjs.org/@litertjs/{name}/-/{name}-2.6.0.tgz"
        with urllib.request.urlopen(url, timeout=90) as response, archive.open("wb") as fh:
            shutil.copyfileobj(response, fh)
        check(hashlib.sha256(archive.read_bytes()).hexdigest() == digest, name)
        with tarfile.open(archive, "r:gz") as tg:
            js = tg.extractfile("package/dist/index.js").read().decode()
            if name == "core":
                js = "// Nitaoto: resolve the bundled wasm-utils locally.\n" + js.replace("@litertjs/wasm-utils", "./wasm-utils.js")
                for variant in ("", "_compat"):
                    for ext in ("js", "wasm"):
                        file = f"litert_wasm{variant}_internal.{ext}"
                        (out/file).write_bytes(tg.extractfile("package/wasm/"+file).read())
            (dest/(name+".js")).write_text(js)


def build(apk, out):
    check(hashlib.sha256(apk.read_bytes()).hexdigest() == SHA256, "Unexpected APK digest")
    new = set((SOURCE/"added.txt").read_text().split())
    for sub in ("audio", "plots"):
        (out/sub).mkdir()
    plots = defaultdict(dict)
    catalog, features = [], {}
    with ZipFile(apk) as z:
        def table(name):
            return [l.split("\t") for l in z.read(f"assets/{name}.tsv").decode().splitlines()]
        def index(name):
            return {k: rest for k, *rest in table(name)}
        sounds = index("matches")
        links = index("links")
        credits = index("credits")
        levels = index("loudness")
        notes = defaultdict(list)
        for k, role, text in table("attribution"):
            notes[k].append([role, text])
        check(sounds.keys() == links.keys() == credits.keys() == levels.keys(), "Recording IDs")
        check(notes.keys() <= sounds.keys() and new <= sounds.keys(), "Unknown recording")
        types = table("catalog20")
        for label, name, ja, en, code, parent, parent_en, family, family_en, keywords, members in types:
            check(1 <= len(members.split()) <= 15, label)
            for k in members.split():
                check(re.fullmatch(r"(fs|wm|np|soc)[0-9]+", k), k)
                source_name, _, path, spec, dynamics, artist, *_ = sounds[k]
                samples, sha, *near = links[k]
                kind, title, creator, url, lic, terms = credits[k]
                check(source_name == name and path in (f"review/{k}.ogg", f"match/{k}.ogg"), k)
                check(url.startswith("https://") and terms.startswith("https://"), k)
                buf = z.read("assets/"+path)
                check(hashlib.sha256(buf).hexdigest() == sha, "Audio mismatch "+k)
                src = f"audio/{k}.ogg"
                (out/src).write_bytes(buf)
                key, n, wave, bands, image, fingerprint, f, d = table("charts/"+k)[0]
                check((key,n,fingerprint,f,d) == (k,samples,sha,spec,dynamics), "Plot mismatch "+k)
                plots[k[-2:]][k] = [int(n), wave, list(map(int,bands.split(","))), image]
                profiles = [list(map(int,x.split(","))) for x in (f,d)]
                features[k] = [*profiles, artist.strip().lower()]
                level = float(levels[k][0])
                check(-24 <= level <= 0, k)
                catalog.append(dict(clip_id=k, label_id=label, ja=ja, en=en, family=family, parent=parent,
                                    familyEn=family_en, parentEn=parent_en,
                                    keywords=" ".join((name,keywords,parent_en,family_en)), added=k in new,
                                    seconds=f"{int(n)/32000:.2f}", wave=bars(wave), src=src, lufs=level,
                                    title=title, creator=creator, source_url=url, source=kind, license=lic,
                                    license_url=terms, notes=notes[k], near=near))
        ids = [r["clip_id"] for r in catalog]
        # Android indexes follow matches.tsv, while the web UI groups by catalog type.
        order = {k: i for i, k in enumerate(sounds)}
        for filename in ("yamnet-u8.bin", "yamnet-pink8.bin"):
            data = z.read("assets/"+filename)
            check(len(data) == len(ids)*1024, filename)
            (out/filename).write_bytes(b"".join(data[1024*order[k]:1024*(order[k]+1)] for k in ids))
        (out/"yamnet-embedding.tflite").write_bytes(z.read("assets/yamnet-embedding.tflite"))
        for file in ("Apache-2.0.txt", "YAMNet.txt"):
            (out/file).write_bytes(z.read("assets/notices/"+file))
    runtime(out)
    check(set(ids) == sounds.keys() and len(ids) == 2594, "Catalog membership")
    check(len(set(r["label_id"] for r in catalog)) == len(types) == 1530, "Types")
    for k, chunk in plots.items():
        (out/"plots"/(k+".json")).write_text(encode(chunk))
    for r in catalog:
        r["src"] += "?v=android100"
    (out/"catalog.js").write_text("const rows="+encode(catalog)+";\n")
    (out/"profiles.js").write_text("const profiles="+encode(features)+",initialIds="+encode(INITIAL)+";\n")
    replacements = {"__IDS__":encode(ids), "__NEW__":str(len(new)),
                    "__COUNT__":f"{len(types):,}種類・{len(ids):,}件の録音"}
    # Fingerprint the final JS and CSS after inserting catalog IDs into the scripts.
    # Write HTML last so all referenced files are available for hashing.
    def versioned(match):
        name = match.group(2)
        digest = hashlib.sha256((out/name).read_bytes()).hexdigest()[:12]
        return f'{match.group(1)}"{name}?v={digest}"'

    for path in sorted(SOURCE.iterdir(), key=lambda p: p.suffix == ".html"):
        if path.suffix not in {".js", ".css", ".html", ".svg"}:
            continue
        text = path.read_text()
        for key, value in replacements.items():
            text = text.replace(key, value)
        if path.suffix == ".html":
            text = re.sub(r'((?:href|src)=)"([\w-]+\.(?:js|css))(?:\?[^"]*)?"', versioned, text)
        (out/path.name).write_text(text)
    print(replacements["__COUNT__"], "new recordings:", len(new))


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        if len(sys.argv) == 2:
            apk = Path(sys.argv[1])
        else:
            apk = Path(tmp)/"release.apk"
            with urllib.request.urlopen(APK, timeout=120) as response, apk.open("wb") as fh:
                shutil.copyfileobj(response, fh)
        dest = Path(tmp)/"public"
        dest.mkdir()
        build(apk, dest)
        if OUT.exists():
            if not (OUT/"profiles.js").is_file():
                raise ValueError("Unrecognized public directory")
            shutil.rmtree(OUT)
        dest.rename(OUT)
