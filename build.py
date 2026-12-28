"""把 src/ 組成單一的 index.html。只用 Python 標準函式庫。

python build.py            產生 index.html（GitHub Pages 用）
python build.py --claude   另外產生 dist/index.html（claude.ai artifact 用）
"""
import base64, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
read = lambda p: (ROOT / p).read_text(encoding="utf-8").replace("\r\n", "\n")
CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"
VOICE = ["pullup", "altitude", "warning", "caution", "lock", "bingo", "counter", "low", "out", "r_go", "r_hot", "r_away", "r_hit", "r_miss", "r_climb", "r_home", "r_surv", "r_outrun",
         "w_go", "w_spike", "w_sam", "w_mag", "w_quiet", "w_kill", "w_hit", "w_lost", "w_home"]

voice = {k: base64.b64encode((ROOT / f"assets/voice/{k}.mp3").read_bytes()).decode() for k in VOICE}
voice_js = "const VOICE=" + json.dumps(voice).replace('", "', '",\n"') + ";\n"

# Blender 模型：任務用的 strike.blend、動畫用的 film.blend、F/A-18 關卡用的 jet.blend，由 tools/export_models.py 匯出
models_js = "const MODELS={..." + read("assets/models/models.json") + ",\n..." + read("assets/models/film.json") + ",\n..." + read("assets/models/jet.json") + "};\n"

# 順序很重要：全部接成同一個 <script>，後面的檔案會用到前面宣告的東西
claude = (read("src/page.html") + read("src/i18n.js") + read("src/core.js") + models_js + read("src/models.js") + read("src/kit.js") + read("src/world.js") + voice_js
          + read("src/audio.js") + read("src/space.js") + read("src/flight.js") + read("src/pad.js") + read("src/arena.js") + read("src/weasel.js") + read("src/sneak.js") + read("src/school.js") + read("src/screens.js").replace("@@INTRO", read("src/intro.js").replace("@@ACTORS", read("src/actors.js")).replace("@@ENDING", read("src/ending.js"))))

meta = read("src/site-meta.html")
site = re.sub(r'<meta name="claude:search".*?>\n', lambda m: meta, claude, count=1).replace(CDN, "three.min.js")
# 搜尋結果用的標題只放在 GitHub Pages 版
site = site.replace("<title>Santa Strike 聖誕老人低空突防</title>", "<title>Santa Strike 聖誕老人低空突防｜免費網頁 3D 飛行遊戲</title>", 1)
(ROOT / "index.html").write_text(site, encoding="utf-8", newline="\n")
print("index.html", len(site.encode()) // 1024, "KB")

if "--claude" in sys.argv:
    (ROOT / "dist").mkdir(exist_ok=True)
    (ROOT / "dist/index.html").write_text(claude, encoding="utf-8", newline="\n")
    print("dist/index.html（發布時要連同 intro.mp3）")
