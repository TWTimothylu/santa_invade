# 聖誕老人低空突防

three.js（r160，全域 `THREE`）做的單頁飛行遊戲。沒有框架、沒有 npm。和使用者用台灣繁體中文溝通；遊戲介面以英文為主、附一種副語言（繁中、日文或只顯示英文），玩家在首頁右上角切換，沒選過就看瀏覽器語言。HUD 和配音是英文，動畫字幕跟著副語言走。

## 指令

- `python build.py`：組出 `index.html`（GitHub Pages）。加 `--claude` 另外產生 `dist/index.html`（claude.ai artifact 版）。
- `D:\Blender\blender.exe -b assets/models/strike.blend -P tools/export_models.py`：改過 `.blend` 後重新匯出模型，再跑 `build.py`。動畫的人物和場景在 `assets/models/film.blend`，用法相同；護航關卡的戰機在 `assets/models/jet.blend`。
- `python -m http.server`：本機試玩。不要用 `file://` 開，`intro.mp3` 會載入失敗。
- `python tests/autopilot.py`：自動駕駛飛三關、生存關卡、潛行關卡、護航關卡和教學關並截圖；可以只跑一部分，例如 `python tests/autopilot.py weasel arena`。改了物理、地形或關卡後要跑。

`index.html` 是產生的檔案，只改 `src/`，再重新 build。

## 發布

- GitHub Pages：https://github.com/TWTimothylu/santa_invade ，網址 https://twtimothylu.github.io/santa_invade/ 。`main` 根目錄直接當網站，推送時 `index.html`、`intro.mp3`、`three.min.js`、`cover.jpg`、`sitemap.xml`、`.nojekyll` 都要在。Pages 已開啟，推送到 `main` 後會自動更新網站。
- claude.ai artifact（公開中）：https://claude.ai/artifact/7Wf73SU14ENqwRcGcD2HF9 。上傳 `dist/index.html` 和 `intro.mp3`；需要 `motion` capability 才有陀螺儀。

## 原始碼

build 會把這些檔案依序接成**同一個 `<script>`**，共用一個作用域，沒有 import。順序不能換，頂層名稱不能重複。`core.js` 結尾打開 `function boot(){`，`screens.js` 結尾才關上。

| 檔案 | 內容 |
|---|---|
| `src/page.html` | HTML、CSS、所有畫面的 DOM |
| `src/site-meta.html` | GitHub Pages 版的搜尋說明、標準網址、結構化資料、分享預覽標籤與 Google Search Console 驗證標記（驗證標記不可刪，否則會失去驗證；搜尋用標題在 `build.py`） |
| `src/i18n.js` | 所有介面文字 `TXT`（[英文, 繁中, 日文]）、副語言 `lang2`、`bi()`／`pl()`／`en()`。介面文字一律加在這裡，不要寫死在其他檔案（只有 `page.html` 的 `#about` 例外，那是沒有 JavaScript 或 WebGL 時的說明） |
| `src/core.js` | 關卡資料 `LEVELS`、存檔 `save`、App 內建瀏覽器偵測、橫式轉向、雜訊、峽谷路線與地形高度 |
| `src/models.js` | 還原 Blender 模型 `geo(名稱)`、禮物換色 `dyed()`、金屬與亮漆的 shader `lacquer()` |
| `src/kit.js` | 渲染器、霧、天空、地面與水的 shader、雪橇隊的組裝與跑步動作 `gallop()`、粒子 `puff`（沿用自「聖誕雪橇降落」） |
| `src/world.js` | `build()` 建關卡：地形、障礙物、房子、雪人；`guide()` 安全航線；`hitObs()` 碰撞；`applyEnv()` 天空與光線 |
| `src/audio.js` | 語音優先順序 `RANK`、F-16 蜂鳴聲 `RWR`、低速警告、配樂、混音 `BUS` |
| `src/space.js` | 立體聲：發聲點 `ear()`、警告聲的方向 `bearing()`／`threat()`、場景音效 `spot()`／`blast()`、飛彈尾焰與都卜勒、山壁風聲、鈴鐺、峽谷回音 |
| `src/flight.js` | 狀態、輸入、氣動模型、自動駕駛、投放與 CCIP、飛彈、GPWS、任務流程、`step()` |
| `src/pad.js` | 手把：挑選裝置、飛行按鍵、選單焦點移動 `padFrame()` |
| `src/arena.js` | 生存關卡：SAM 視線與發射、飛彈物理 `flyRocket()`、送達補給、計分、小地圖 `scope()`、首頁地圖 |
| `src/weasel.js` | 護航關卡：聖誕老人自動飛行與送禮、雷達開關機與選目標、反輻射飛彈、計分、HUD 標示 |
| `src/sneak.js` | 潛行關卡：探照燈的模型與判定、高度上限、被發現 `spotted()`、計分 |
| `src/school.js` | 教學關：課程 `LESSONS`、過關條件 `DO`、說明卡與示意圖、任務提示、這一關的 SAM |
| `src/screens.js` | F-16 HUD、`draw()`、投放小重播、任務重播、設定頁、選單、主迴圈 |
| `src/actors.js` | 動畫的角色與場景：`person()`（米亞、爸爸、精靈）、`bust()`（聖誕老人）、`arm()` 會彎的手臂與手勢、`room()`、`carrier()`，插在 `intro.js` 的 `@@ACTORS` 位置 |
| `src/intro.js` | 58 秒開場動畫，插在 `screens.js` 的 `@@INTRO` 位置 |
| `src/ending.js` | 38 秒結尾動畫的分鏡、字幕與合成配樂，插在 `intro.js` 的 `@@ENDING` 位置，共用開場的角色和播放器 |

`assets/voice/*.mp3` 會以 base64 放進網頁。要新增語音，除了檔案，還要加進 `build.py` 的 `VOICE` 和 `audio.js` 的 `RANK`。

## 要知道的事

- **模型**：雪橇、聖誕老人、馴鹿（`deer`、`leg`、`shin`）、禮物、飛彈、雪人、木屋、小屋都在 `assets/models/strike.blend`，每個 collection 是一個模型，原點就是遊戲裡的原點，Blender 的 +Y 是遊戲的前方 `-z`。匯出只讀材質的自訂屬性（`rgb`、`rough`、`metal`、`glow`、`tint`）和頂點色 `Col`，不讀貼圖；在 Blender 改材質時要一起改自訂屬性。`tools/make_models.py` 會從頭重建並**覆蓋** `strike.blend`，手動改過就只跑匯出。樹、橋、障礙物仍是程式做的。
- **動畫模型**：`film.blend` 由 `tools/make_film.py` 建立（同樣會**覆蓋**），和 `make_models.py` 共用 `tools/modelkit.py`。人物面向 `+z`；頭部零件以頭的半徑為 1，眼球、眼皮、眉毛、嘴、手是分開的 collection，由 `actors.js` 組裝。嘴型（`open`、`small`、`sad`、`smile`、`grin`）、聖誕老人張嘴、帽尖搖晃是形狀鍵，匯出成 morph target；基準（Basis）是閉嘴，存檔時其他形狀鍵的值要是 0。動畫仍由遊戲引擎即時播放，不是預先算好的影片，動作寫在 `intro.js`、`ending.js` 的分鏡裡；`blink(人, 秒)` 每格要呼叫一次，表情才會更新。
- **座標**：公尺，飛行方向是 `-z`，`+x` 向右。關卡裡的距離是 `d = -z`，山脊在 `d = len`，最後目標在 `len + 1050`。
- **狀態** `st`：`home`、`intro`、`fly`、`crash`、`pause`、`end`、`replay`、`brief`（教學關的說明卡，遊戲停住）。物理固定 1/60 秒一步。
- **氣動**：1 G 失速 55 m/s，最佳轉彎速度約 165 m/s（可拉到 9 G）。FBW 限制攻角約 21.5 度。輔助模式的左右是坡度，真實模式是滾轉率。
- **油門**：一支桿，`thr` 0–1 是到軍用推力（`MIL` 0.64），1–`THR_TOP` 是後燃器（全開 `AB` 1.20）。卡點在 `moveThr()`，要多推 `GATE` 才跨得過；一律用 `moveThr()` 移動，不要直接改 `thr`（自動駕駛除外）。沒燃料或受損時進不了 A/B。
- **設定頁**：所有設定都在 `#set`，分操控、按鍵、靈敏度、聲音、顯示五頁（`setPg`），首頁、暫停和結算共用同一個入口 `openSet()`。新設定加進適合的分頁（開關寫在 `drawSet()` 和 `OPT`，滑桿寫在 `AX`），不要另外在首頁加按鈕。結算面板用 `panel(() => [...])` 傳函式，換語言後才能重畫。
- **混音**：`save.vol` 有 `all`（總音量）和五路 `voice`、`warn`、`music`、`fx`、`amb`，1 是原本的平衡，分路最大 1.5；靜音是 `save.mute`。新聲音一律接到 `BUS` 裡對應的那一路，不要直接接 `master`；只有開場的 mp3 例外（已混成一軌，只跟總音量）。
- **立體聲**：使用者要求飛彈和鎖定的警告聲要從威脅的方向傳來。`rwrTone()` 會自動找來源：搜尋、鎖定、追蹤音和「Lock」語音來自 `threat()` 的雷達，發射警報來自那枚飛彈，響的時候會跟著轉；以航向為準，和警告器、威脅清單的左右一致。`caution`、其他語音和潛行關卡的高度警告置中。爆炸等場景音效用 `spot(位置)`／`blast(位置)`，以鏡頭為準；新的一次性音效照用，不要直接建 panner。`mark('tone',…,來源)` 會記下來源，任務重播也有方向。
- **鍵盤**：WASD 操縱（使用者指定；S 拉起、W 壓低，跟著 `save.inv` 反轉），方向鍵上下是油門。改按鍵時首頁 `menu()` 的說明、`school.js` 的 `howTo()`、設定頁的按鍵表 `keyTable()` 和 README 要一起改。
- **操控曲線**：`save.sens` 的 `tr`、`tp`、`sr`、`sp` 是靈敏度倍率，`cr`（左右）、`cp`（俯仰）是反應曲線 0–1，由 `flight.js` 的 `soft()` 計算，預設 0.4。曲線套用在傾斜、搖桿和手把，鍵盤沒有推桿量所以不套用；推到底一律是 1。
- **手把**：`padFrame()` 每格讀一次，取最近有動作的那支，不要直接用 `getGamepads()[0]`（常是空的）。選單用十字鍵移動焦點，新畫面要讓 `padLayer()` 認得；`.pf` 是焦點外框。震動用 `buzz(手機, 手把)` 或 `padKick(重, 輕, 秒)`，持續性的在 `padRumble()`。
- **關卡**：`turns` 是 [路段長, 結束時的航向角]，房子前要留約 500 公尺直線才瞄得準；轉彎太急會超過可飛的 G。改完用 autopilot 確認。
- **生存關卡**：`LEVELS[3]` 的 `arena:true`（判斷用 `isA()`），和前三關是不同規則，結局只看前 `STORY` 關。地形是 `core.js` 的 `peaks()`：`RING`、`SIDE` 是山谷中線，`HOMES` 房子、`SAMS` 防空位置（`build()` 會在附近挑視野最好的高處）、`TOUR` 只給自動駕駛用。場地中心在 z=-3500，邊長 8.8 公里。這一關沒有路線，不要用 `guide()`、`pathX()`、`L.len` 判斷進度。飛彈只在這關有真實的燃燒與慣性：`BURN` 燃燒秒數、`BOOST` 推力、`DRAGK` 阻力、`TURNK` 轉彎耗能；目前調成 150 m/s 會被追上，220 m/s 以上大多甩得掉。離地 100 呎（`HIDE`）以下、900 公尺外的 SAM 看不到。
- **潛行關卡**：`LEVELS[4]` 的 `dark:true`（判斷用 `isS()`、還在峽谷裡用 `inDark()`），沿用峽谷地形。高度上限是當地谷緣的高度 `ceilY()`（使用者指定和山谷上緣一樣高），超過或碰到光束就立刻失敗，撞山也是，一律從頭飛、沒有檢查點；出了峽谷才解除。每盞燈只能掃山谷的一部分，一定要留永遠照不到的安全區（使用者指定），導引就放在安全區；兩側交錯的 `twin` 只能掃上半部，不可以蓋住谷底（使用者指定）。燈寫在 `lights`（種類見 `sneak.js` 開頭），要放在彎道之間的直線處，相位速度不要快過每秒 0.8 弧度，否則來不及閃。改完用 autopilot 的 `SNEAK` 確認。
- **護航關卡**：`LEVELS[6]` 的 `sead:true`（判斷用 `isW()`；`arena` 也是 true，所以 `isA()` 同時成立，要分開處理時先判斷 `isW()`）。玩家開 F/A-18（`jet`），雪橇隊 `craft` 在這一關是聖誕老人 `SA`，沿路線自動飛、自動送 6 間，耐久 3。地圖資料用 `mapOf()` 取得。雷達共 8 座（原本 12 座，使用者反映太難而減少），摧毀 4 座就拿滿該項分數。投放鍵變成發射 HARM（`magnum()`），只能鎖定正在照射、有視線、機首 60 度內的雷達：遠射逼它關機一段時間（`QUIET`），已射向聖誕老人的飛彈也會失去導引；1500 公尺（`KILLD`）內發射直接摧毀。帶 4 枚，聖誕老人每送達一間就補滿並修好戰機。威脅資訊由 `rankThreats()` 統一排序（飛彈正飛向聖誕老人 → 快對他開火 → 針對玩家 → 其他，已有 HARM 飛過去的排最後），結果在 `SW.list`；清單 `threatList()`、HUD 和戰況圖共用 1–8 的編號，HARM 自動鎖定清單中打得到的第一座，新的提示也要從 `SW.list` 取，不要另外排序。這一關用戰況圖 `saPage()` 取代小地圖 `scope()` 和圓形警告器 `rwrDraw()`：形狀代表是什麼（飛機＝自己、S＝聖誕老人、菱形編號＝雷達、尖角＝飛彈），顏色代表在打誰（橘 `FOES`＝聖誕老人、紅 `FOE`＝玩家、綠＝自己人），使用者曾反映分不清楚誰是誰，新增符號不要和現有形狀或顏色重複。「Magnum」是玩家自己喊的，聲線和塔台不同（`make_voice.py` 的 `PILOT`），字幕標「你：」。警告文字的位置只留給玩家自己的危險，聖誕老人的危險顯示在清單。飛彈的 `r.at` 是目標，沒有值代表追玩家；警告音和警告器只算追玩家的（`chased()`）。玩家不出手時聖誕老人一定要會被擊落，改完用 autopilot 的 `WEASEL` 確認。模型由 `tools/make_jet.py` 建立（會**覆蓋** `jet.blend`）。戰機外形依使用者提供的 F/A-18E 三視圖（每公尺約 21.08 像素）量出，面板線、國徽、雪花等是投影到表面上的薄片，不是貼圖；掛架和噴嘴的位置要和 `weasel.js` 的 `racks`、`flames` 一致。
- **教學關**：`LEVELS[TRAIN]`（5）的 `school:true`（判斷用 `isT()`），排在陣列最後以免存檔編號改變，但首頁清單排第一。十課，做到了就換下一課，失敗只重來這一課、不扣分；完成記在 `save.school`，不影響星等和結局。沒玩過的人（`newbie()`）看完開場會直接進教學關，略過則在首頁預選它。判斷輔助或真實一律用 `asst()`，不要直接讀 `save.assist`（教學會暫時強制其中一種）。飛彈用生存關卡的物理：放誘餌課不放就會被打中，甩飛彈課不加速就會被打中，改了 `BURN` 等參數要重新確認。文字是 `i18n.js` 的 `s_`、`d_`、`o_` 開頭。改完用 autopilot 的 `SCHOOL` 確認，它會每課都做對一次、再各故意做錯一次。
- **手機橫式**：直拿時整個 `#root` 用 CSS 轉 90 度（`side`）。畫面尺寸要用 `VW()`/`VH()`，指標座標要用 `at2(e)`，不要直接用 `innerWidth` 或 `clientX`。開場動畫是直式，播放時 `film_` 為 true，不轉。
- **陀螺儀**：iOS 要由點擊觸發 `requestPermission()`；FB、IG、LINE 等內建瀏覽器通常拿不到，會跳提醒。
- **警告音**：使用者要求和 F-16 一樣，只用 F-16 有的語音（Pull up、Altitude、Warning、Caution、Lock、Bingo、Chaff flare、Low、Out）和蜂鳴聲。不要加回民航 GPWS 語音，除非使用者要求。語音用 `tools/make_voice.py`（Kokoro，裝在 `tools/.venv`，模型檔不進 repo）產生，蜂鳴聲在 `RWR` 即時合成，靜電由 `fizz()` 在播放時疊上去（強度 `FIZZ`）；語音解碼後由 `wornTape()` 做成老錄音的質感（參數 `WORN`），音檔本身保持乾淨；不要擷取網路影片的錄音。雷達分三段：`expo` 超過 0.15 是搜尋、超過 `LOCK` 是鎖定、超過 1.7 發射飛彈。鎖定期間 `lockWatch()` 會持續重複 `track` 音（前三關和生存關卡共用）；HUD 在有飛彈追來時優先顯示 `BREAK`，但仍排在地形警告之後。來襲方向由仿 F-16 的圓形警告器 `rwrDraw()` 顯示（位置在 `rwrPos()`），飛彈進入視野時用 `foeBox()` 細框標出；一律用 HUD 的綠色細線，使用者不要紅光、大箭頭、方位文字和底色框。
- **配樂**：Carol of the Bells（公版）與原創段落。不要使用 Top Gun 的音樂、台詞或素材。
- **開場動畫**：使用者要求每次載入都播，所以一律先顯示開始畫面 `#splash`，玩家在這裡選輔助或真實（`#ask`，記在 `save.assist`、`save.picked`），選了就播放、可略過，不記錄看過沒有。時間軸由 `intro.mp3` 的播放時間驅動。改鏡頭長度要同時改 `SHOTS`、`SUBS` 和 `tools/mix_intro.py`，再重做 mp3。字幕翻譯在 `TR`，句數和順序要和 `SUBS`、`CARDS` 相同；主控台可用 `strike.intro.lang = 'ja'` 切換測試。分鏡在 `storyboard/index.html`。
- **首頁**：左邊 `#menu`、右邊 `#plan` 航線圖，中間留給雪橇（`draw()` 裡把鏡頭往左移）。航線圖由 `chart()` 用 `pathX` 和 `LEVELS` 即時畫，改關卡會自動更新。`#root` 的 class：`short` 是高度 480 以下（手機橫式），`thin` 是寬度不到 620（不顯示航線圖）。星等門檻在 `starsFor()`，首頁和結算共用。
- **全螢幕**：開始畫面、首頁和所有選單的 `.full` 按鈕，由 `flipFull()` 切換；`canFull` 為 false（例如 iPhone 的瀏覽器）時不顯示。
- **結尾動畫**：三關都投進主目標（`save.won`）後，結算畫面的主按鈕變成「看結局」，選單也會多一個「看結局」。橫式播放，不轉直。聲音全部即時合成（`ENDEV`，秒數要和 `ENDING` 的鏡頭長度對齊），塔台那句沿用 `r_home`；字幕是 `ESUBS`、`ECARDS` 和 `TR` 的 `esubs`、`ecards`。預覽用 `strike.intro.ending()`。
- **除錯**：主控台有 `strike`，例如 `strike.level(2)`、`strike.start()`、`strike.bot = true`（自動駕駛）、`strike.s`（目前狀態）、`strike.intro.seek(41)`。

## 還沒驗證的

- 沒有在實體手機上量過流暢度，也沒有實測過傾斜手感。
- 配音語氣和音量平衡沒有人工聽過。
