"""One canonical PCM per release clip. Interim producer until Android ships this format."""

import base64
import ctypes as ct
import hashlib
import io
import os

import numpy as np
from ai_edge_litert.interpreter import Interpreter
from PIL import Image
from scipy.signal import lfilter

MODEL_SHA = "56be2b0acf3f6d069dcfec7db3634d8a1e8526bef2f37188d253cb83cc768366"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


sf = ct.CDLL("libsndfile.so.1")


class SF(ct.Structure):
    _fields_ = [
        ("frames", ct.c_longlong),
        ("sr", ct.c_int),
        ("channels", ct.c_int),
        ("fmt", ct.c_int),
        ("sections", ct.c_int),
        ("seek", ct.c_int),
    ]


sf.sf_open.argtypes = [ct.c_char_p, ct.c_int, ct.POINTER(SF)]
sf.sf_open.restype = ct.c_void_p
sf.sf_readf_float.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_longlong]
sf.sf_readf_float.restype = ct.c_longlong
sf.sf_close.argtypes = [ct.c_void_p]


def decode(path):
    info = SF()
    f = sf.sf_open(os.fsencode(path), 16, ct.byref(info))
    try:
        check(
            f
            and (info.sr, info.channels) == (32000, 1)
            and 16000 <= info.frames <= 160000,
            path,
        )
        a = np.empty(info.frames, "f")
        n = sf.sf_readf_float(f, a.ctypes.data, len(a))
        a = a[:n]
        return a.astype("d")
    finally:
        if f:
            sf.sf_close(f)


def loud(x):
    y = lfilter(
        [1.5111778995687646, -2.464889413360141, 1.0416332735222955],
        [1.0, -1.5390450962506403, 0.626966855981559],
        x,
    )
    y = lfilter([1.0, -2.0, 1.0], [1.0, -1.9850896689886883, 0.9851453206695515], y)
    energy = np.r_[0.0, np.cumsum(y * y)]
    starts = np.unique(np.r_[np.arange(0, len(y) - 12799, 3200), len(y) - 12800])
    block = (energy[starts + 12800] - energy[starts]) / 12800
    ok = block[block >= 1.1725e-7]
    return (
        -0.691 + 10 * np.log10(ok[ok >= ok.mean() * 0.1].mean()) if len(ok) else -np.inf
    )


def downsample(x):
    y = np.convolve(x, lp, mode="same")[::2]
    y = y - y.mean(dtype="d")
    gain = min(
        0.08 / max(1e-8, float(np.sqrt(np.mean(y * y, dtype="d")))),
        0.97 / max(1e-8, float(np.max(np.abs(y)))),
    )
    return np.array(y * gain, dtype="f")


t = np.arange(-16, 17)
lp = np.sinc(0.47 * t) * np.hanning(33)
lp /= lp.sum()


def check_environment(path):
    sf.sf_version_string.restype = ct.c_char_p
    check(sf.sf_version_string() == b"libsndfile-1.2.2", "Use libsndfile 1.2.2")
    check(sha(path.read_bytes()) == MODEL_SHA, "YAMNet model")


def init(path):
    global model, inp, out
    model = Interpreter(model_path=str(path), num_threads=1)
    model.allocate_tensors()
    a, b = model.get_input_details()[0], model.get_output_details()[0]
    inp, out = a["index"], b["index"]
    check(a["dtype"] == np.float32 and tuple(a["shape"]) == (15600,), "Input")
    check(
        b["dtype"] == np.int8
        and tuple(b["shape"]) == (1, 1, 1, 1024)
        and b["quantization"][1] == -128
        and out == 115,
        "Embedding",
    )


def embedding(x):
    y = downsample(x)
    if len(y) < 15600:
        y = np.pad(y, (0, 15600 - len(y)))
    last = len(y) - 15600
    acc = np.zeros(1024, dtype=np.int32)
    for start in [*range(0, last, 7680), last]:
        model.set_tensor(inp, y[start : start + 15600])
        model.invoke()
        acc += model.get_tensor(out).reshape(-1).astype(np.int32) + 128
    check(acc.max() > 0, "Empty embedding")
    return np.rint(255 * acc / acc.max()).astype("uint8")


WINDOW = np.hanning(1024)
EDGES = 2 * 2 ** (np.arange(49) / 6)
BINS = []
for lo, hi in zip(EDGES, EDGES[1:]):
    bins = np.arange(int(np.ceil(lo)), int(np.ceil(hi)))
    BINS.append(bins if len(bins) else np.array([int(np.sqrt(lo * hi) + 0.5)]))
BINS[-1] = np.append(BINS[-1], 512)
COLORS = np.array(
    [
        [12, 29, 46],
        [32, 54, 91],
        [37, 99, 129],
        [27, 153, 151],
        [119, 206, 155],
        [249, 222, 116],
        [255, 249, 213],
    ]
)
PALETTE = (
    np.rint([np.interp(np.linspace(0, 6, 64), np.arange(7), v) for v in COLORS.T])
    .T.astype("uint8")
    .tobytes()
)


def chart(x):
    starts = np.arange(0, len(x), 400)
    bounds = np.stack(
        [np.minimum.reduceat(x, starts), np.maximum.reduceat(x, starts)], axis=1
    )
    wave = np.floor(bounds * 127 + 0.5).astype("int8")
    padded = np.pad(x - x.mean(), 512)
    frames = np.lib.stride_tricks.sliding_window_view(padded, 1024)[starts]
    mag = np.abs(np.fft.rfft(frames * WINDOW))
    power = (mag**2).sum(0)
    power[[0, -1]] *= 0.5
    pct = np.add.reduceat(power, [0, 8, 64])
    check(pct.sum() > 0, "Missing energy")
    exact = 100 * pct / pct.sum()
    shares = np.floor(exact).astype(int)
    shares[np.argsort(shares - exact, kind="stable")[: 100 - shares.sum()]] += 1
    mag *= 2 / WINDOW.sum()
    mag[:, [0, -1]] *= 0.5
    peaks = np.maximum.reduceat(mag, np.arange(0, len(mag), 2), axis=0)
    grid = np.array([peaks[:, idx].max(1) for idx in [*BINS[::-1], [0, 1]]])
    values = np.clip((20 * np.log10(np.maximum(grid, 1e-8)) + 85) / 70, 0, 1)
    png = Image.fromarray(np.floor(values * 63 + 0.5).astype("uint8"))
    png.putpalette(PALETTE)
    buf = io.BytesIO()
    png.save(buf, format="PNG")
    return [
        len(x),
        base64.b64encode(wave).decode(),
        shares.tolist(),
        base64.b64encode(buf.getvalue()).decode(),
    ]


def extract(path):
    pcm = np.rint(np.clip(decode(path) * 32768, -32768, 32767)).astype("<i2")
    check(16000 <= len(pcm) <= 160000, path)
    x = pcm.astype("d") / 32768
    return (path.stem, sha(pcm), embedding(x), round(float(loud(x)), 3), chart(x))


def rank(catalog, vectors):
    # Keep ties in ascending clip_id order, collapse types only after sorting.
    rows = sorted(catalog, key=lambda r: r["clip_id"])
    x = np.array([vectors[r["clip_id"]] for r in rows], dtype="d")
    norms = (x * x).sum(1)
    for start in range(0, len(rows), 128):
        q = x[start : start + 128]
        scores = (q @ x.T) / np.sqrt(norms[start : start + 128, None] * norms)
        for a, order in zip(rows[start:], np.argsort(-scores, axis=1, kind="stable")):
            used = {a["label_id"]}
            near = []
            for idx in order:
                b = rows[idx]
                if b["label_id"] in used or a["artist"] == b["artist"]:
                    continue
                used.add(b["label_id"])
                near.append(b["clip_id"])
                if len(near) == 8:
                    break
            check(len(near) == 8, a["clip_id"])
            a["near"] = near
