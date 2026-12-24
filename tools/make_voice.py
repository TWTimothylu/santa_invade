"""產生遊戲語音到 assets/voice/。改完要重新執行 build.py。

python tools/make_voice.py              重做座艙警告（F-16 風格女聲）
python tools/make_voice.py pullup lock  只重做指定的幾句
python tools/make_voice.py --radio      重做塔台男聲

安裝（不需要 ffmpeg）：
  python -m venv tools/.venv
  tools/.venv/Scripts/python -m pip install kokoro-onnx soundfile scipy
  從 https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 下載
  kokoro-v1.0.onnx 和 voices-v1.0.bin 放在 tools/。
"""
import pathlib, sys
import kokoro_onnx, numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "assets/voice"
RATE = 24000
# 機上語音是同一段錄音重播，所以每個字只合成一次，再原樣接起來。(文字, 次數, 語速)
COCKPIT = {"pullup": ("Pull up.", 2, 1.25), "altitude": ("Altitude.", 2, 1.25), "warning": ("Warning.", 2, 1.2), "caution": ("Caution.", 2, 1.2),
           "bingo": ("Bingo.", 2, 1.2), "lock": ("Lock.", 2, 1.15), "counter": ("Chaff, flare.", 1, 1.25), "low": ("Low.", 1, 1.05), "out": ("Out!", 1, 0.9)}
RADIO = {"r_go": ("Santa One, you are cleared into the canyon. Stay low, stay fast.", 1.12), "r_hot": ("Target in sight. Cleared hot.", 1.15),
         "r_away": ("Gift away!", 1.1), "r_hit": ("Direct hit! Straight through the roof!", 1.15), "r_miss": ("No joy. Gift is outside the house.", 1.15),
         "r_climb": ("Climb, climb! Get out of there!", 1.2), "r_home": ("Mission complete. Merry Christmas, Santa One.", 1.1)}


def frames(x, n):
    return np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1) + 1e-12)


def trim(x):
    n = RATE // 200
    on = np.flatnonzero(frames(x, n) > np.abs(x).max() * 0.012)
    x = x[max(0, on[0] - 1) * n : (on[-1] + 3) * n].copy()
    k = RATE // 125
    x[:k] *= np.linspace(0, 1, k)
    x[-k:] *= np.linspace(1, 0, k)
    return x


def band(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], "bandpass", fs=RATE, output="sos"), x)


def squeeze(x, ratio):
    """壓縮：把小聲的部分拉近大聲的部分，聽起來平、近、沒有情緒起伏。"""
    env = np.maximum(frames(np.pad(x, (0, 120)), 120), 1e-4)
    env = np.convolve(np.pad(env, 2, "edge"), np.ones(5) / 5, "valid")
    e = np.interp(np.arange(len(x)), np.arange(len(env)) * 120 + 60, env)
    top = e.max()
    return x * (np.maximum(e, top * 0.06) / top) ** (1 / ratio - 1)


def level(x, db):
    f = frames(x, RATE // 50)
    x = x * 10 ** (db / 20) / np.sqrt(np.mean(f[f > f.max() * 0.1] ** 2))
    return np.tanh(x * 1.1) / 1.1 * 0.95


def main(args):
    k = kokoro_onnx.Kokoro(str(HERE / "kokoro-v1.0.onnx"), str(HERE / "voices-v1.0.bin"))
    names = [a for a in args if not a.startswith("-")] or list(RADIO if "--radio" in args else COCKPIT)
    for n in names:
        if n in COCKPIT:
            text, times, speed = COCKPIT[n]
            a, sr = k.create(text, voice="af_river", speed=speed, lang="en-us")
            x = level(squeeze(band(trim(a), 160, 6500), 1.7), -14)
            gap = np.zeros(int(RATE * 0.09))
            x = np.concatenate([x] + [gap, x] * (times - 1))
        else:
            text, speed = RADIO[n]
            a, sr = k.create(text, voice="am_michael", speed=speed, lang="en-us")
            x = level(squeeze(band(trim(a), 480, 2900), 4), -14.8)
        assert sr == RATE
        sf.write(OUT / f"{n}.mp3", x, RATE, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="CONSTANT", compression_level=0.75)
        print(f"{n:9s}{len(x) / RATE:.2f}s {(OUT / f'{n}.mp3').stat().st_size}B")


main(sys.argv[1:])
