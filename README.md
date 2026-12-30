# CSC Beast Engineer (`game-siegeengineer`)

Phaser 3 + TypeScript + Vite 2D 橫向動作遊戲（中鋼資訊處的逆襲）。

---

## 開發指令

```powershell
npm install
npm run dev        # 啟動 Vite 開發伺服器
npm run typecheck  # tsc --noEmit
npm run build      # tsc --noEmit && vite build
```

---

## 目前進度與主角 Sprite Sheet 整合成果

### 1. 主角 7×12（84 格）2D Sprite Sheet
- **圖集檔案**：`public/sprites/creeper_man_grid/spritesheet.png`（`3072×1792`，透明底 PNG，每格 `256×256`）
- **預覽圖**：`public/sprites/creeper_man_grid/spritesheet_preview.png`
- **切格座標**：`public/sprites/creeper_man_grid/spritesheet.json`
- **動作列配置（每列 12 格，由上而下）**：
  - Row 0 (`0..11`)：`IDLE`（站立呼吸微晃）
  - Row 1 (`12..23`)：`WALK`（雙腳交替跨步）
  - Row 2 (`24..35`)：`JUMP`（起跳 → 滯空 → 落地緩衝）
  - Row 3 (`36..47`)：`ATTACK`（蓄力 → 跨步出拳＋弧線 → 收拳）
  - Row 4 (`48..59`)：`HURT`（受擊後仰 → 踉蹌回穩）
  - Row 5 (`60..71`)：`ULT`（聚氣爆發上勾拳＋金色能量環）
  - Row 6 (`72..83`)：`TRANSFORM`（蓄能 → 綠色電光爆發 → 覺醒站姿）

### 2. 遊戲端程式整合
- `src/scenes/BootScene.ts`：預載 `sprites/creeper_man_grid/spritesheet.png` 為 `creeper_human`（`frameWidth: 256`, `frameHeight: 256`）。
- `src/entities/Player.ts`：
  - 主角 `human` 型態改用 `creeper_human`（`humanScale = 0.5`）並註冊 `human_idle`、`human_run`、`human_jump`、`human_attack`、`human_hurt`、`human_ult`、`human_transform` 動畫。
  - `applyFormBody()` 依 `FORMS.human` (`48×106`) 換算縮放後物理碰撞箱與腳底 12px 邊距對齊；切換至 `ox` / `horse` / `dog` 型態時自動切回 `scale = 1`。
  - 保留蹲下鑽風管（`48px` 高度壓縮）與衝刺殘影（同步繼承當前 `scale`）。
- `src/scenes/TitleScene.ts`：標題畫面 `1: 工程師` 展示圖更新為 `creeper_human`（`scale: 0.62`）。

---

## 本專案使用的本地 AI Skill 與產圖管線（2GB VRAM / MX570 A）

### 1. `local-sprite-sheet`（主力：格狀 2D Sprite Sheet 生成）
- **位置**：`C:\Users\170134\.gemini\config\skills\local-sprite-sheet\SKILL.md`
- **用途**：不依賴雲端生圖 API，於本機 `D:\AI\sd_venv` 產出外觀一致、動作連貫的多列格狀 Sprite Sheet。
- **核心腳本**：
  1. `scripts/generate_blockout.py`：生成各動作 12 格 `512×512` 幾何色塊底圖與 Canny 邊緣線稿（鎖定腳底基準線與配色）。
  2. `scripts/sprite_pipeline.py`：以 `Lykon/DreamShaper`（SD 1.5 非動漫底模）+ `lllyasviel/sd-controlnet-canny` + Img2Img（`strength=0.46`, `cn-scale=0.85`, 固定 `seed=4242`）搭配可選 LoRA 與 `float16 + sequential_cpu_offload + vae.enable_slicing()` 逐格生成並套用賽璐璐後製。
  3. `scripts/pack_grid.py`：邊界取色 Flood-fill + 封閉光環內區背景剔除 + 1px 外緣亮度侵蝕 + RGB 去污染，依腳底對齊打包為 `256×256` Grid PNG 與 JSON。

### 2. `local-tachie-diffusers`（輔助：單張角色立繪／換裝差分）
- **位置**：`C:\Users\170134\.gemini\config\skills\local-tachie-diffusers\SKILL.md`
- **用途**：使用 `stablediffusionapi/anything-v5` + `h94/IP-Adapter` 產出單張立繪與後製風格（`cel`、`watercolor`、`halftone`），適合做高解析度立繪 / Cut-in 提案，不直接用於多格連貫序列圖。
