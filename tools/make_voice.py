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
from scipy.signal import butter, resample, sosfilt

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "assets/voice"
RATE = 24000
# (文字, 聲線, 語速, 變調倍率, 次數, 高音上限 Hz)。同一個字合成一次再原樣重播；語速是變調之後的速度。
# Pull up 用音標：一般念法的 P 沒有送氣，聽起來像西班牙語，所以寫成 pʰ；要急，所以念得快、間隔短。
# Chaff flare 用 | 分開：兩個字各自合成、都念重音，再用 fall() 讓音調像國語四聲一樣由高往下降。
COCKPIT = {"pullup": ("/pʰˌʊl ˈʌp!", "af_nova", 1.35, 1.2, 2, 8000), "altitude": ("Altitude.", "af_sarah", 1.12, 1.14, 2, 3000),
           "warning": ("Warning!", "af_sarah", 1.0, 0.96, 2, 3000), "caution": ("Caution.", "af_sarah", 1.0, 0.98, 2, 3000),
           "lock": ("Lock.", "af_sarah", 0.9, 0.92, 2, 3000), "bingo": ("Bingo.", "af_sarah", 1.0, 0.9, 2, 3000),
           "counter": ("/ʧˈæf!|flˈɛɹ.", "af_sarah", 1.1, 1.1, 1, 8000), "low": ("Low.", "af_sarah", 1.0, 1.0, 1, 3000), "out": ("Out.", "af_sarah", 1.0, 1.0, 1, 3000)}
RADIO = {"r_go": ("Santa One, you are cleared into the canyon. Stay low, stay fast.", 1.12), "r_hot": ("Target in sight. Cleared hot.", 1.15),
         "r_away": ("Gift away!", 1.1), "r_hit": ("Direct hit! Straight through the roof!", 1.15), "r_miss": ("No joy. Gift is outside the house.", 1.15),
         "r_climb": ("Climb, climb! Get out of there!", 1.2), "r_surv": ("Twelve houses, any order. Stay behind the ridges and keep moving.", 1.15), "r_outrun": ("Missile is out of energy. You outran it!", 1.15),
         "r_home": ("Mission complete. Merry Christmas, Santa One.", 1.1),
         # 壓制防空關卡
         "w_go": ("Hornet One, radars are hot ahead. Keep them off Santa.", 1.15), "w_spike": ("Santa is spiked! Put a harm on that radar.", 1.2), "w_sam": ("Missile launch on Santa! Shut that radar down!", 1.25),
         "w_mag": ("Magnum!", 1.1), "w_quiet": ("Radar is off the air.", 1.15), "w_kill": ("Good kill! Radar destroyed.", 1.15), "w_hit": ("Santa is hit! Santa is hit!", 1.2), "w_lost": ("Santa is down! Santa is down!", 1.15),
         "w_home": ("Santa is clear. Merry Christmas, Hornet One.", 1.1)}


PILOT = {"w_mag": "am_fenrir"}   # 玩家自己喊的台詞：換聲線、頻寬較寬，和塔台（am_michael）分得開
TEMPO = 1.3   # 座艙警告全部加速的倍率，音高不變；塔台不套用
CH = 1.05   # Chaff 的 ch 語速，越慢氣音越長


def frames(x, n):
    return np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1) + 1e-12)


def trim(x, floor=0.004, tail=4):
    n = RATE // 200
    on = np.flatnonzero(frames(x, n) > np.abs(x).max() * floor)   # 門檻要低，不然會切掉 P 的爆破音
    x = x[max(0, on[0] - 2) * n : (on[-1] + tail) * n].copy()
    k = RATE // 400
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


def fall(x, hi=1.22, lo=0.8):
    """音調從 hi 倍滑到 lo 倍，並讓開頭比結尾大聲，做出重音。"""
    pos = np.cumsum(np.linspace(hi, lo, int(len(x) * 2 / (hi + lo))))
    y = np.interp(pos[pos < len(x) - 1], np.arange(len(x)), x)
    y = y * np.linspace(1.15, 0.8, len(y))
    return y / np.abs(y).max()


def crisp(x, head, tail=None):
    """調整子音（高頻比低頻強的片段）：母音前的放大 head dB，母音後的調整 tail dB，母音不動。"""
    n = RATE // 200
    hi = frames(sosfilt(butter(4, 2000, "highpass", fs=RATE, output="sos"), x), n)
    lo = frames(sosfilt(butter(4, 1000, fs=RATE, output="sos"), x), n)
    db = np.where(np.arange(len(hi)) < np.argmax(lo > lo.max() * 0.4), head, head if tail is None else tail)
    db = np.convolve(np.pad((hi > lo * 0.8) * db.astype(float), 1, "edge"), np.ones(3) / 3, "valid")
    y = x * 10 ** (np.interp(np.arange(len(x)), np.arange(len(db)) * n + n / 2, db) / 20)
    return y / np.abs(y).max()


def swap_ch(x, donor, amp):
    """把 x 開頭的 ch 換成 donor 的 ch。af_sarah 的 ch 前面帶喉音又短，聽起來像 j；af_kore 的沒有喉音、氣音長。
    amp 是氣音最大值相對於母音的倍數。"""
    n = RATE // 200

    def split(y):
        air = sosfilt(butter(4, 1500, "highpass", fs=RATE, output="sos"), y)
        hi = frames(air, n)
        lo = frames(sosfilt(butter(4, 700, fs=RATE, output="sos"), y), n)
        s = np.argmax(hi > lo.max() * 0.03)
        return air, s * n, (s + np.argmax(lo[s:] > lo[s:].max() * 0.4)) * n

    air, s, v = split(donor)
    ch = air[max(0, s - n) : v].copy()
    ch *= amp * np.abs(x).max() / np.abs(ch).max()
    # 母音從低頻穩定變強的地方開始
    lo = frames(sosfilt(butter(4, 700, fs=RATE, output="sos"), x), n)
    loud = lo > lo.max() * 0.4
    at = next(i for i in range(len(loud)) if loud[i : i + 6].all()) * n
    vowel, k = x[at:].copy(), n
    vowel[:k] *= np.linspace(0, 1, k)
    ch[-k:] *= np.linspace(1, 0, k)
    ch[-k:] += vowel[:k]
    return np.concatenate([ch, vowel[k:]])


def clip_r(x, keep):
    """只留母音開始後 keep 秒，後面很快淡掉，讓 Flare 結尾的 r 不要拖。"""
    f = frames(x, RATE // 200)
    end = np.argmax(f > f.max() * 0.4) * (RATE // 200) + int(RATE * keep)
    x = x[: end + RATE // 20].copy()
    m = len(x) - end
    if m > 0:
        x[-m:] *= np.linspace(1, 0, m) ** 2
    return x


def hurry(x, k):
    """加速 k 倍但維持音高（WSOLA）：每次往前跳 k 倍的距離，再找波形最吻合的位置疊接。"""
    n, h, seek = RATE // 40, RATE // 80, RATE // 125   # 25 ms 的窗、12.5 ms 一格、前後各找 8 ms
    win = np.hanning(n + 1)[:n]
    pad = np.concatenate([np.zeros(h), x, np.zeros(n * 2 + seek)])
    total = int(len(x) / k)
    y, at = np.zeros(total + n * 3), 0
    for i in range(total // h + 2):
        want = int(i * h * k)
        if i:
            ideal = pad[at + h : at + h + n]
            if len(ideal) < n:
                break
            spots = range(max(0, want - seek), min(len(pad) - n, want + seek) + 1)
            at = max(spots, key=lambda p: pad[p : p + n] @ ideal / (np.linalg.norm(pad[p : p + n]) + 1e-3), default=None)
            if at is None:
                break
        y[i * h : i * h + n] += pad[at : at + n] * win
    y = y[h : h + total]
    y[-h // 4 :] *= np.linspace(1, 0, len(y[-h // 4 :]))
    return y


def level(x, db):
    f = frames(x, RATE // 50)
    x = x * 10 ** (db / 20) / np.sqrt(np.mean(f[f > f.max() * 0.1] ** 2))
    return np.tanh(x * 1.1) / 1.1 * 0.95


def main(args):
    k = kokoro_onnx.Kokoro(str(HERE / "kokoro-v1.0.onnx"), str(HERE / "voices-v1.0.bin"))
    names = [a for a in args if not a.startswith("-")] or list(RADIO if "--radio" in args else COCKPIT)
    for n in names:
        if n in COCKPIT:
            text, voice, speed, pitch, times, top = COCKPIT[n]
            words = []
            for w in text.lstrip("/").split("|"):
                a, sr = k.create(w, voice=voice, speed=speed / pitch, lang="en-us", is_phonemes=text[0] == "/")
                w = resample(a, int(len(a) / pitch))
                w = trim(w) if top == 8000 else trim(w, 0.012, 2)   # 重視子音的兩句保留完整頭尾
                if n == "counter":   # Chaff：只加強 Ch，ff 壓低；Flare：r 收短
                    w = crisp(w, 3, 0) if words else swap_ch(crisp(w, 0, -7), trim(k.create("ʧʃˈæf!", voice="af_kore", speed=CH, lang="en-us", is_phonemes=True)[0]), 0.55)
                    w = clip_r(w, 0.2) if words else w
                words.append(w)
            x = words[0] if len(words) == 1 else np.concatenate([np.concatenate([fall(w), np.zeros(int(RATE * 0.05))]) for w in words])
            if n == "pullup":
                x = crisp(x, 15)
            x = sosfilt(butter(6, top, fs=RATE, output="sos"), sosfilt(butter(2, 200, "highpass", fs=RATE, output="sos"), x))
            x = hurry(x, TEMPO)
            x *= 0.85 / np.abs(x).max()
            x = np.concatenate([x] + [np.zeros(int(RATE * (0.07 if n == "pullup" else 0.2) / TEMPO)), x] * (times - 1))
        else:
            text, speed = RADIO[n]
            a, sr = k.create(text, voice=PILOT.get(n, "am_michael"), speed=speed, lang="en-us")
            x = level(squeeze(band(trim(a), *((250, 4200) if n in PILOT else (480, 2900))), 4), -14.8)
        assert sr == RATE
        sf.write(OUT / f"{n}.mp3", x, RATE, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="CONSTANT", compression_level=0.75)
        print(f"{n:9s}{len(x) / RATE:.2f}s {(OUT / f'{n}.mp3').stat().st_size}B")


main(sys.argv[1:])
