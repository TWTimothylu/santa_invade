# 聖誕老人低空突防

駕駛聖誕老人的雪橇，低空高速穿越峽谷，閃過橋、纜線和煙火飛彈，把禮物精準投進房子。

**開始玩：https://twtimothylu.github.io/santa_invade/**

手機請用 Safari 或 Chrome 開啟，才能傾斜手機操縱。

## 操控

| | 電腦 | 手機 |
|---|---|---|
| 操縱 | 方向鍵，或按住滑鼠拖曳（下＝拉起） | 傾斜手機，或左側搖桿 |
| 油門 | W／S | 右側滑桿 |
| 投禮物 | 空白鍵 | 投禮物 |
| 星星誘餌 | F | 星星誘餌 |
| 加力 | Shift | 紅鼻加力 |
| 減速板 | B | 油門拉到底 |
| 切換視角 | V | 眼睛圖示 |

## 開發

原始碼在 `src/`，改完執行 `python build.py` 會重新產生根目錄的 `index.html`。不要直接改 `index.html`。

在自己的電腦上試玩：`python -m http.server`，再開啟 http://localhost:8000 。

架構、測試和注意事項寫在 [CLAUDE.md](CLAUDE.md)。

three.js r160 為 MIT 授權。
