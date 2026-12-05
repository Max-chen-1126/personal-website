# weilingchen.fyi — 設計與開發規劃（Source of Truth）

> 本文件是這個網站唯一的設計依據。任何技術選型、資料結構、視覺規範、開發順序的變更，都先改這裡，再改程式碼。
> 最後更新：2026-12-05

---

## 0. 目標與非目標

**目標**

1. **個人名片**：首頁一句話介紹自己，並提供 GitHub / LinkedIn / Email 等 Quick Links。
2. **學習筆記歸檔**：以「系列（Series）」為單位整理公開課、讀書筆記，章節有順序、有進度、可以上下篇連續閱讀。
3. **閱讀體驗優先**：長文讀起來舒服；中英混排、程式碼、數學公式都好看。
4. **低調的 Geek 感**：風格克制，細節講究；交互流暢但不搶戲。
5. **零維護成本**：純靜態網站，push 到 GitHub 就自動部署。

**非目標（至少第一版不做）**

- 不做 CMS / 後台；內容就是 repo 裡的 Markdown。
- 不做多語系（全站以繁中為主，英文術語直接混排）。
- 不做會員、按讚、瀏覽數等需要後端的功能。
- 不做獨立的 About / Now 頁面：介紹只放在首頁，之後需要再加。
- 不做勘誤表單：讀者回饋改用 giscus 留言（§7.1）。

---

## 1. 設計原則

1. **系列是一級概念**：系列有自己的資料（來源、狀態、章節數），總覽頁、進度、上下篇都由資料自動產生，不手動維護清單。
2. **內容就是 Markdown**：筆記用 Markdown / MDX 撰寫，需要豐富呈現時使用共用元件（§3.5），不為單篇手寫 HTML。
3. **預設零 JS**：頁面是純靜態 HTML；只有真正需要互動的地方才載入 script，而且捲到才載入。
4. **Geek 感來自細節**：等寬字只用在 metadata 層（導覽、日期、標籤、章節編號、程式碼），標題與內文用 sans，中英混排才整齊。
5. **網址永久有效**：網址不含章節編號，調整順序或搬動檔案不會讓舊連結失效。
6. **首次載入要快**：中文用系統字、只自架一套等寬字；圖片與筆記放在一起，交給 Astro 的圖片管線最佳化。
7. **從零開始，不 fork 主題**：系列優先的資料模型與自訂視覺是本站核心，套用以 posts 為中心的現成主題反而要大改。

---

## 2. 技術選型

| 範疇 | 選擇 | 備註 |
|---|---|---|
| 框架 | Astro 7 | 純靜態輸出（`output: 'static'`） |
| 語言 | TypeScript（strict） | `astro check` 放進 CI |
| 樣式 | Tailwind CSS v4 + `@tailwindcss/typography` | v4 透過 `@tailwindcss/vite` 安裝，設定寫在 CSS 的 `@theme`；用 `@plugin "@tailwindcss/typography"` 載入 |
| 內容 | Content Layer（`glob()` loader）+ Markdown/MDX | MDX 用於需要嵌入元件的文章；schema 的 `z` 從 `astro/zod` 匯入（Zod 4） |
| Markdown 管線 | `unified()`（`@astrojs/markdown-remark`） | Astro 7 預設的 Sätteri 不跑 remark/rehype 外掛，KaTeX 需要 unified |
| 程式碼高亮 | `astro-expressive-code` | 深淺雙主題；複製按鈕 |
| 數學 | `remark-math` + `rehype-katex`（build 時渲染） | KaTeX CSS 在所有筆記頁載入；字型只在用到時才下載。`katex` 版本要與 `rehype-katex` 內建的一致 |
| 搜尋 | Pagefind | `Cmd/Ctrl + K` 開啟 modal |
| SEO | `@astrojs/sitemap`、`@astrojs/rss`、自己寫的 `<SEO>` 元件 | canonical、OG、Twitter card |
| 字型 | `@fontsource-variable/jetbrains-mono`（自架） | 中文用系統字 |
| 分析 | Cloudflare Web Analytics | 免費、不使用 cookie |
| 部署 | GitHub → Cloudflare（Pages 或 Workers Static Assets） | 見 §7 |

---

## 3. 視覺與交互規範

### 3.1 字型

```css
/* 若之後加入 Inter，放在最前面："Inter Variable", */
--font-sans: -apple-system, BlinkMacSystemFont, "PingFang TC",
             "Microsoft JhengHei", "Noto Sans TC", system-ui, sans-serif;
--font-mono: "JetBrains Mono Variable", ui-monospace, "SF Mono", Menlo, monospace;
```

- **Inter 是選配**：系統字（SF Pro）已經夠好看。如果之後想讓各平台的英文字看起來一致，再加入 Inter（約 50KB）。
- **等寬字用在**：導覽列、日期、標籤、章節編號（`01 /`）、程式碼、TOC 的編號、Quick Links、頁尾。
- **Sans 用在**：標題、內文。
- 打開 JetBrains Mono 的連字（`font-feature-settings: "calt"`），但只在程式碼區塊裡。

### 3.2 色彩 token（CSS variables）

| Token | Light | Dark | 用途 |
|---|---|---|---|
| `--bg` | `#FBFAF8` | `#0D1117` | 頁面背景 |
| `--bg-subtle` | `#F3F2EE` | `#161B22` | 卡片、行內程式碼 |
| `--fg` | `#1C1C1E` | `#E6EDF3` | 內文 |
| `--fg-muted` | `#5F6368` | `#8B949E` | 日期、metadata |
| `--border` | `#E4E2DC` | `#30363D` | 分隔線 |
| `--accent` | `#0F766E`（teal-700） | `#5EEAD4`（teal-300） | 連結、高亮、TOC 當前項目 |

- 只有一個 accent 色。驗收標準：內文與 `--fg-muted` 對背景的對比度至少 WCAG AA（4.5:1）。
- 主題有三種狀態：`system` / `light` / `dark`。在 `<head>` 用 inline script 讀取 `localStorage`，在第一次繪製前設好 `data-theme`，避免閃爍。

### 3.3 版面與排版

- 內文最大寬度 `42rem`（約 68ch，大約一行 38 個中文字）。
- 內文字級：桌面 `17px`，手機 `16px`；行高 `1.8`（中文比英文需要更大的行高）。
- 段落間距 `1.25em`；標題上方留白比下方多，讓標題貼近它所屬的段落。
- 中英文之間自動加空白：寫作時自己加（不靠 JS），建議搭配編輯器 lint（如 `autocorrect`）。
- 文章頁在桌面版（≥1280px）把 TOC 放在右側 sticky；平板與手機改為放在標題下方的可折疊 `<details>`。

### 3.4 交互清單

| 交互 | 實作 | 優先序 |
|---|---|---|
| 換頁淡入淡出 | CSS `@view-transition { navigation: auto; }` | P1 |
| 滑鼠移上去就預先載入 | Astro `prefetch: { defaultStrategy: 'hover' }` | P1 |
| 深淺色切換 | 頁首按鈕，三態循環 | P1 |
| TOC 捲動高亮 | `IntersectionObserver` | P1 |
| 程式碼複製 | Expressive Code 內建 | P1 |
| 系列上下篇 | build 時計算 | P1 |
| `Cmd/Ctrl + K`、`/` 搜尋 | Pagefind JS API + 自製 `<dialog>` | P2 |
| 閱讀進度條（頁首 2px 細線，只算筆記本文） | CSS scroll-driven animation（`view-timeline`），不用 JS；不支援的瀏覽器不顯示 | P2 |
| 標題錨點 `#` | `rehype-autolink-headings` | P2 |
| 鍵盤導覽：`j/k` 上下段（h2）、`[` / `]` 上下章、`?` 快捷鍵說明 | 小段 script；輸入框內、有 dialog 開著時不作用 | P3 |

- **所有動畫遵守 `prefers-reduced-motion`**。
- 動畫時間 150–200ms，`ease-out`。

### 3.5 內容元件（MDX）—— 取代手寫 HTML

**決定：筆記原始檔維持 Markdown / MDX，不為每篇手寫 HTML。** 需要豐富呈現時，用一組統一風格的 MDX 元件。工作流程：作者提供 Markdown → Claude 轉成 MDX，在適當位置插入元件。

為什麼不手寫 HTML：
- 樣式會漂移：每篇各自寫 HTML，改一次全站風格就得逐篇修。
- TOC、搜尋、RSS、閱讀時間都依賴結構化內容；手寫 HTML 要自己維持結構。
- 一篇幾千字的 HTML 很難再回頭修改；Markdown 自己就能改。
- 互動效果寫成元件可以重複使用，不必每篇重做。

元件分兩層：

**通用元件**（`src/components/mdx/`，任何筆記都能用）

| 元件 | 用途 | JS |
|---|---|---|
| `<Callout type="note\|tip\|warn\|summary\|question" title?>` | 重點、摘要、提醒 | 無 |
| `<Details summary>` | 可折疊的證明、補充 | 無 |
| `<Recall q>` | 自我檢核卡：先看問題，點開看答案（答案可含程式碼） | 無 |
| `<Timestamp at="m:ss">` | 跳到課程影片的該時間點（讀取 frontmatter 的 `video`） | 無 |
| `<Figure src alt caption?>` | 圖片 + 圖說 + 點擊放大；經 Astro `<Image>` 最佳化 | 少量 |
| `<DemoFrame title caption? interactive?>` | 圖表／互動示範的統一外框 | 無 |
| `<Cite source href at? translated?>` | 引用外部資料的短句（≤ 1–2 句），附來源與時間戳連結；其餘內容改寫 | 無 |

**課程專屬示範**（`src/components/demos/`，build 時算好的 SVG，互動部分用原生 JS）

| 元件 | 內容 | 互動 |
|---|---|---|
| `<TrainingLoop>` | 一輪訓練的資料流（桌面 2×3 迴圈、手機直排） | — |
| `<PerceptronDiagram>` | 單一神經元示意圖（依投影片重繪，非截圖） | — |
| `<ActivationExplorer>` | Sigmoid／Tanh／ReLU／Leaky ReLU／GELU 的函數與導數，滑桿看 g(z)、g′(z)，附用途與注意事項 | ✓ |
| `<SoftmaxPlayground>` | 調 logits 與溫度 T，看 softmax 機率、Cross-entropy 與 MSE | ✓ |
| `<GradientDescent2D>` | 二維損失曲面（canvas）上的梯度下降：SGD／Momentum／Adam、學習率、batch 大小、點選起點 | ✓ |
| `<BackpropStepper>` | x → z₁ → a₁ → ŷ → J 的前向與反向傳播，逐步顯示數值與梯度 | ✓ |
| `<RnnStepper>` | RNN 攤開成四個時間步，逐步看隱藏狀態怎麼往下傳；可換輸入序列 | ✓ |
| `<RnnGradientFlow>` | 調 w_hh 與序列長度，看梯度往回傳時爆炸或消失（對數刻度） | ✓ |
| `<AttentionHeatmap>` | 七個詞的 self-attention 矩陣：兩個 head、因果遮罩、點選 query | ✓ |
| `<OverfittingCurves>` | 訓練／驗證損失示意與 early stopping | — |

之後可能加：`<Compare>`（左右對照）、`<Steps>`（編號步驟）、`<Embed>`（點擊才載入的 YouTube / Colab 嵌入）、`<Chart>`（從 `plot.ts` 抽出的通用圖表）。原則是第二篇筆記真的需要時才抽，不預先做。作業頁專用的 `<RepoCard>`、`<CodeRef>` 見 §5「作業頁」。

原則：
- 互動示範用 Astro 元件內的原生 `<script>`（同一頁多個實例也能運作），不引入 UI framework；圖表在 build 時算成 SVG，不用圖表 library。
- 課程投影片的圖不直接截圖放進 repo（版權），改用元件重繪並註明出處。
- 元件只用 §3.2 的 design tokens，深淺色自動跟隨。
- 不需要互動的筆記就是純 Markdown，不必強加元件。

---

## 4. 資訊架構

### 4.1 路由

| 路徑 | 內容 |
|---|---|
| `/` | 名片（名字、一句話介紹、Quick Links）→ 正在進行的系列（含進度）→ 最近更新的筆記 |
| `/series/` | 所有系列，分成「進行中」「已完成」兩組 |
| `/series/[series]/` | 系列總覽：簡介、原始課程／書籍連結、章節清單、進度 |
| `/notes/[series]/[slug]/` | 筆記內頁 |
| `/notes/[slug]/` | 不屬於任何系列的單篇筆記 |
| `/tags/`、`/tags/[tag]/` | 標籤 |
| `/rss.xml`、`/sitemap-index.xml` | 訂閱、SEO |
| `/404` | 自訂 404 頁 |

### 4.2 專案結構

```text
.
├── DESIGN.md                    # 本文件
├── astro.config.mjs             # unified() Markdown 管線、Expressive Code、MDX
├── src/
│   ├── content.config.ts        # collection 定義
│   ├── env.d.ts                 # Astro.locals 型別（Timestamp 用）
│   ├── config/site.ts           # 個人資料、Quick Links、導覽
│   ├── content/
│   │   ├── series/
│   │   │   └── mit-6s191.yaml   # 系列資料 + 章節大綱
│   │   └── notes/
│   │       ├── mit-6s191/
│   │       │   └── 01-foundations-of-deep-learning.mdx
│   │       └── standalone/      # 不屬於系列的單篇（尚未使用）
│   ├── components/
│   │   ├── mdx/                 # 通用 MDX 元件（§3.5）
│   │   ├── demos/               # 課程專屬圖表與互動示範（§3.5）
│   │   └── *.astro              # Header、Footer、ThemeToggle、Toc、SeriesNav、ChapterList…
│   ├── layouts/BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   ├── series/index.astro、series/[series].astro
│   │   └── notes/[...id].astro
│   ├── styles/global.css        # Tailwind + design tokens + 圖表樣式
│   └── utils/                   # content.ts（排序、上下篇、閱讀時間）、plot.ts（SVG 圖表）
└── public/                      # 只放 favicon、robots.txt、共用 OG 圖
```

圖片與筆記放在一起時，改用 `<NN>-<slug>/index.mdx` 資料夾形式。

### 4.3 內容模型（`src/content.config.ts`）

實際定義見 [`src/content.config.ts`](src/content.config.ts)，重點：

**`series`**（`src/content/series/*.yaml`）

| 欄位 | 說明 |
|---|---|
| `title`、`shortTitle?`、`description` | 系列名稱；`shortTitle` 用於麵包屑與列表 |
| `kind` | `course` / `book` / `topic` |
| `status` | `planned` / `ongoing` / `completed` / `paused` |
| `source?` | `{ name, url?, author? }` |
| `links` | 外部連結（課程官網、播放清單） |
| `outline` | 預定章節 `{ order, title }`；還沒寫的章節在系列頁顯示「整理中」，也決定進度的分母 |

**`notes`**（`src/content/notes/**/*.{md,mdx}`）

| 欄位 | 說明 |
|---|---|
| `title`、`description`、`date`、`updated?` | `description` 必填，用於 SEO 與列表 |
| `series?` + `order?` | 指向系列；有 `series` 就必須有 `order` |
| `tags` | 標籤，產生 `/tags/[tag]/` |
| `draft` | `true` 時只在 `npm run dev` 出現 |
| `video?`、`slides?` | 課程影片與投影片；`<Timestamp>` 依 `video` 產生時間點連結 |
| `cover?` | 封面圖（目前未使用） |

- 網址：`mit-6s191/01-foundations-of-deep-learning.mdx` → `/notes/mit-6s191/foundations-of-deep-learning/`（去掉數字前綴）；也可在 frontmatter 用 `slug` 覆寫。
- 驗證：欄位錯誤、缺 `order`、指向不存在的系列，都會讓 build 失敗並指出是哪一篇。

### 4.4 個人設定（`src/config/site.ts`）

所有個人資料集中在 [`src/config/site.ts`](src/config/site.ts)，改這一個檔案全站同步：

| 欄位 | 用途 |
|---|---|
| `title` | 站名，直接用網域 `weilingchen.fyi`；頁首以 `~/weilingchen.fyi` 等寬字顯示 |
| `description` | 預設的 meta description |
| `author`、`intro`、`bio` | 首頁介紹（`intro` 是大標，`bio` 是副文） |
| `links` | Quick Links（GitHub、LinkedIn、`mailto:hi@weilingchen.fyi`）；RSS 是訂閱功能，不放這裡，只放頁尾 |
| `nav` | 頁首導覽（series、tags） |
| `repo` | 頁尾 source 連結、之後的「在 GitHub 上建議修改」 |

頭像是 `src/assets/avatar.jpg`，由首頁直接 import，經 Astro 圖片管線轉成 96px webp（1x / 2x）。

- `href` 是空字串的連結**不會顯示**。要新增平台（X、Threads、Resume）就在陣列多加一行。
- Email 用 `hi@weilingchen.fyi` 而不是直接放個人 Gmail：網頁上的信箱容易被爬蟲收集，轉寄地址日後也可以隨時更換或關閉。轉寄已由 Cloudflare Email Routing 設定完成（§7）。

---

## 5. 頁面規格

### 首頁 `/`

```text
weilingchen.fyi                               series  tags  ⌘K  ◐
──────────────────────────────────────────────────────────────────
[avatar]  <intro>
          <bio>

[github]  [linkedin]  [email]                       ← 等寬字、小字

## 進行中
MIT 6.S191 Intro to Deep Learning      ███████░░░  7/10
System Design Interview Vol.1          ██░░░░░░░░  2/12

## 最近更新
2026-12-01  02 / CNN 與卷積的直覺           mit-6s191
2026-11-28  01 / Caching 策略               system-design
```

### 筆記內頁

- 頁首：系列名稱（連結）→ 標題 → `日期 · 更新日期 · 閱讀時間 · 第 N / M 章`。
- 內文：Typography + Expressive Code + KaTeX。
- 右側 TOC（只列 h2/h3）。
- 頁尾：上一篇 / 下一篇卡片 → 該系列完整章節清單（可折疊，標出當前章）→ 標籤。

### 系列總覽頁

- 標題、簡介、原始來源連結、狀態徽章、進度條。
- 章節列表：`01  標題  日期`；`outline` 裡還沒寫的章節以灰色顯示「整理中」。

### 作業頁（已設計，尚未實作）

課程作業（例如 MIT 6.S191 的 Labs）連到自己做的 GitHub repo，並說明做法與結果。作業是自己動手做的成果，比聽課筆記更能代表作者，所以要有專門的呈現方式。

**內容模型：作業也是一篇筆記，不另開 collection。** `notes` schema 增加：

| 欄位 | 說明 |
|---|---|
| `kind` | `lecture`（預設）或 `lab` |
| `repo?` | 作業的 GitHub repo 網址（`kind: lab` 時必填） |
| `commit?` | 這篇文章對應的 commit SHA；`<CodeRef>` 依此取程式碼 |
| `colab?` | Colab 連結，顯示「Open in Colab」按鈕 |

- 系列的 `outline` 每項也可加 `kind: lab`，讓尚未完成的作業一樣顯示在章節列表。
- 作業和講課依 `order` 排在同一個系列裡；章節列表、上下篇卡片在作業前標一個 `lab` 標籤；系列頁另外列出「作業」區塊。
- 搜尋、RSS、標籤不需要修改。

**元件**

| 元件 | 用途 |
|---|---|
| `<RepoCard>` | 文章開頭：repo 名稱、說明、主要語言、最後更新時間、Open in Colab。build 時呼叫 GitHub API（CI 用 `GITHUB_TOKEN` 避開每小時 60 次的限制）；失敗時改用 frontmatter，不讓 build 失敗 |
| `<CodeRef path lines?>` | build 時從 repo 依 `commit` 抓指定檔案與行數，用 Expressive Code 顯示，標題列連到 GitHub 對應行號。文章引用的程式碼不必複製貼上，固定 commit 後 repo 重構也不會讓舊文章壞掉 |
| `<Steps>` | 做法拆成編號步驟 |
| `<Figure>`（既有） | 訓練曲線、指標表。圖片放進筆記資料夾，不直接連 repo 裡的檔案 |

**文章結構**（`npm run new` 選作業時套用的模板）：目標（作業要求）→ 我的做法 → 結果（指標表、曲線）→ 踩到的坑 → 還可以怎麼改進。

**注意**
- `<CodeRef>`、`<RepoCard>` 需要作業 repo 是 public。
- repo 若包含課程提供的起始程式碼，要確認其授權，並在 repo 的 README 註明哪些是課程提供、哪些是自己寫的。

---

## 6. 開發階段（以完成條件驗收）

### Phase 1 — 骨架與設計系統

- [x] `npm create astro@latest`（minimal、TypeScript strict）
- [x] Tailwind v4 + typography、design tokens（§3.2）、字型（§3.1）
- [x] `BaseLayout`：`<html lang="zh-Hant">`、防閃爍主題腳本、頁首、頁尾、skip link
- [x] `ThemeToggle`（三態）
- [x] 跨文件 View Transitions + prefetch
- [x] 首頁（介紹 + Quick Links + 系列／最近更新的佔位）、404 頁、favicon
- [x] Lighthouse 實測（2026-12-05，PageSpeed Insights，正式網址）：首頁與筆記頁、行動版與桌面版，四項皆 100（筆記頁原本無障礙 96，修正示範按鈕對比後為 100；LCP 行動版 1.1–1.5 s、桌面版 0.3–0.5 s）
- **完成條件**：切換主題、重新整理、換頁都不會閃爍；Lighthouse 四項分數 ≥ 95。

### Phase 2 — 內容模型與閱讀體驗

- [x] `content.config.ts`（§4.3）＋ 第一個系列 MIT 6.S191、Lecture 1 筆記（程式碼、公式、互動示範）
- [x] 首頁、`/series/`、`/series/[series]/`、筆記內頁
- [x] Expressive Code、KaTeX、標題錨點
- [x] 通用 MDX 元件與 Lecture 1 的課程示範（§3.5）
- [x] TOC（捲動高亮；手機版為可折疊目錄）、上下篇、系列進度、閱讀時間
- [x] `draft` 篇章在 production 時排除
- [ ] 第二篇筆記（Lecture 2）上線，實際驗證上下篇導覽
- **完成條件**：新增一篇筆記只需要建一個 md 檔；frontmatter 寫錯時 build 會失敗並顯示清楚的錯誤；手機版閱讀舒適。

### Phase 3 — 搜尋、SEO、上線準備

- [x] Pagefind + `Cmd/Ctrl + K`（或 `/`）自製 dialog：用 Pagefind JS API，結果直接跳到命中最多的段落；時間戳、標題錨點、KaTeX MathML 不進索引
- [x] RSS（全文）：`/rss.xml` 用 container API 渲染 MDX，互動示範換成「到網站上查看」連結；`<head>` 有 alternate link，頁尾有 rss 連結
- [x] sitemap、`<SEO>`（canonical、OG / Twitter、article meta、JSON-LD、共用 OG 圖 `public/og.png`，由 `scripts/og-image.mjs` 產生）、`robots.txt`
- [x] 標籤頁 `/tags/`、`/tags/[tag]/`，`site.ts` 的 `nav` 加回 tags
- [x] giscus 留言（捲到附近才載入、跟著主題切換）+「在 GitHub 上建議修改」連結；已設定 `categoryId`（§7.1）
- [x] GitHub Actions：`npm ci` → `astro check` → build → 確認 Pagefind 索引存在；Node 版本讀 `.node-version`
- [x] 上線後用 opengraph.xyz 確認分享卡片：0 錯誤，圖片 1200×630；分享標題去掉 ` · weilingchen.fyi` 後綴（`og:site_name` 已顯示網域）
- **完成條件**：搜尋中文關鍵字能找到內容；在 opengraph.xyz 之類的工具預覽分享卡片正常。

### Phase 4 — 部署與網域

見 §7。**完成條件**：`https://weilingchen.fyi` 可以連上，`www` 會導向根網域，push 到 `main` 會自動部署，PR 會產生預覽網址。

- [x] Workers Builds 連結 GitHub，push 到 `main` 自動部署（2026-12-05；Git 連線曾中斷，重新連結後 push 約 50 秒上線）
- [x] `weilingchen.fyi` 自訂網域、HTTPS；路徑、尾斜線導向、404、RSS、sitemap、搜尋索引、安全與快取標頭都在正式網址確認過
- [x] `www` 導向根網域：`www` A 紀錄 `192.0.2.0`（Proxied）+ Redirect Rule，301，保留路徑與 query string
- [x] **Always Use HTTPS** 已開啟：`http://` 301 到 `https://`
- [ ] 第一個 PR 確認 Preview 網址（Worker 的 workers.dev 目前是 Disabled，需確認是否影響 Preview）
- [x] Lighthouse（PageSpeed Insights）四項皆 100，見 Phase 2；筆記頁的對比問題（示範按鈕選取狀態 4.45:1）已把底色從 12% 調到 8%（4.69:1）

**量測注意**：本機 `npx lighthouse`（Chrome 154 headless）會多出一支 153 KB、看起來來自同網域的 script，桌面版分數因此掉到 65–70；直接用 curl 請求同一網址是 404，瀏覽器實際載入也沒有它，所以是本機 Chrome 的問題，不是網站的。效能分數以 PageSpeed Insights 為準。

### Phase 5 — 選配增強（上線後依需求再做）

- [ ] 每篇文章自動產生 OG 圖（satori，需要中文字型子集化）
- [ ] Mermaid（lazy-load）
- [ ] 進階 MDX 元件：`<Chart>`、`<Demo>`、`<Compare>`、`<Steps>`、`<Embed>`
- [x] 閱讀進度條、`j/k` 鍵盤導覽（另有 `[` / `]` 換章、`?` 說明）
- [x] 新增筆記的模板 script（`npm run new`）
- [ ] 作業頁：`kind: lab`、`<RepoCard>`、`<CodeRef>`、`<Steps>`、作業模板（設計見 §5「作業頁」）

---

## 7. 部署（Cloudflare）

**架構**：Cloudflare Workers 靜態資源（Workers Static Assets）直接提供 `dist/`，沒有 Worker 程式、不用 Astro 的 Cloudflare adapter。設定在 [`wrangler.jsonc`](wrangler.jsonc)：

| 設定 | 值 | 作用 |
|---|---|---|
| `assets.directory` | `./dist` | Astro + Pagefind 的 build 結果 |
| `assets.not_found_handling` | `404-page` | 找不到的路徑回 `404.html`（狀態碼 404） |
| `assets.html_handling` | `auto-trailing-slash` | `/notes/x` 307 導到 `/notes/x/` |
| `routes` | `weilingchen.fyi`（`custom_domain: true`） | 部署時自動建立 DNS 紀錄與憑證 |
| `previews` | `{}` | 非 main 分支產生 Preview 網址（需 Wrangler ≥ 4.135） |

`public/_headers`：全站安全標頭（`nosniff`、`Referrer-Policy`、`Permissions-Policy`、`X-Frame-Options`）；`/_astro/*` 快取一年（檔名含 hash）；`/pagefind/*` 快取一小時。暫不加 CSP（KaTeX、giscus iframe、inline script 需要逐一列白名單，之後再評估）。

**部署流程**：push 到 `main` → Workers Builds 執行 `npm run build` → `npx wrangler deploy`。其他分支執行 `npx wrangler preview`，產生 Preview 網址。Node 版本讀 `.node-version`，Wrangler 版本用 `package.json` 裡的。GitHub Actions 的 CI 另外跑 `wrangler deploy --dry-run` 檢查設定。

**一次性設定（Dashboard）**

1. **Workers & Pages** → **Create application** → **Import a repository** → 授權 GitHub，選 `personal-website`。
   - Project name 必須是 `weilingchen-fyi`（與 `wrangler.jsonc` 的 `name` 相同）。
   - Build command：`npm run build`；Deploy command：`npx wrangler deploy`；Non-production branch deploy command：`npx wrangler preview`。
   - 不需要設定環境變數。
2. 第一次部署會依 `routes` 綁定 `weilingchen.fyi`。若根網域已有 A / CNAME 紀錄會失敗，需先刪除；若 build token 權限不足，改在 Worker 的 **Settings → Domains & Routes** 手動加入。
3. `www` 導向根網域（已完成）：
   - DNS 新增 `A` 紀錄 `www` → `192.0.2.0`，**Proxied**（佔位位址，請求不會真的送到那裡）。
   - **Rules → Redirect Rules** → 範本「Redirect from WWW to root」，301，保留 query string。
   - 靜態資源的 `_redirects` 不能依主機名稱導向，所以用 Redirect Rule。
4. ✅ **Email Routing**：`hi@weilingchen.fyi` 已轉寄到個人信箱（2026-12-05 完成；catch-all 維持停用）。
5. 開啟 **Web Analytics**（不用 cookie，不需要同意橫幅）。
6. 網域已設定 2027-11-05 自動續約，確認付款方式有效即可。
7. Preview 網址預設公開（有 `X-Robots-Tag: noindex`）。內容本來就公開，暫不加 Cloudflare Access。

**疑難排解**：push 後網站沒更新時，先看 Worker 的 **Settings → Builds** 是否顯示「disconnected from your Git account」。是的話到 **Manage** 確認 GitHub App「Cloudflare Workers and Pages」能存取這個 repo，必要時 Disconnect 後重新 Connect（不影響已上線的版本與網域），再 push 一次觸發建置。

### 7.1 讀者回饋：giscus 留言

讀者回饋（包含指出錯誤）統一用 **giscus**：留言存在這個 repo 的 GitHub Discussions，一篇文章對應一個 discussion。

- 完全免費、不需要後端；留言時 GitHub 會寄通知到作者信箱。
- 前置條件：repo 是 public，並開啟 Discussions、安裝 giscus GitHub App。
- 文章底部 lazy-load（捲到才載入 iframe）；深淺色切換時用 `postMessage` 同步 giscus 主題。
- 同一處再放「在 GitHub 上建議修改」連結，直接開啟該篇 Markdown 的編輯頁，讓讀者發 PR 修正。
- 取捨：讀者需要有 GitHub 帳號才能留言。對技術筆記的讀者群來說可以接受；若之後發現有需要，再加回勘誤表單（Worker + Turnstile + Email Routing，全在免費額度內）。

### 7.2 Public repo 規範

Repo 是公開的，網站原始碼與筆記本來就公開，但以下內容**不能 commit**：

- `.env*`、API key、token 等任何憑證（目前純靜態站本來就不需要）。
- 個人 Gmail、電話、住址等聯絡資訊（對外一律用 `hi@weilingchen.fyi`）。
- 未公開的課程講義、付費課程原始檔、有版權的書籍內容（筆記用自己的話整理，引用附出處）。
- 照片的 EXIF 定位資訊：放照片前先確認沒有 GPS 資料（macOS：`mdls -name kMDItemLatitude <檔案>`）。
- 草稿可以 commit（`draft: true` 不會出現在網站上），但要知道它在 GitHub 上看得到；真正私密的草稿放在 repo 以外。

`.gitignore` 已排除 `.env*`、`node_modules/`、`dist/`、`.astro/`、`.wrangler/`、`.DS_Store`。

---

## 8. 寫作流程

```bash
# 1. 新增筆記（互動式問答；自動帶出下一章編號與大綱章名，建立草稿）
npm run new
#    也可以直接給參數：
#    npm run new -- --series mit-6s191 --title "Deep Sequence Modeling" --tags "deep-learning, rnn"
#    → src/content/notes/<series>/<NN>-<slug>.mdx（有圖片時手動改成 <NN>-<slug>/index.mdx）
#    寫完把 draft 改成 false

# 2. 本地預覽
npm run dev

# 3. 要測試搜尋時
npm run build && npm run preview

# 4. 發佈
git push   # Cloudflare 自動 build
```

Frontmatter 模板：

```yaml
---
title: CNN 與卷積的直覺
description: 從局部感受野、權重共享到 pooling，整理 Lecture 3 的核心概念。
date: 2026-12-01
series: mit-6s191
order: 2
tags: [deep-learning, cnn]
video: https://www.youtube.com/watch?v=...
slides: https://introtodeeplearning.com/slides/...pdf
draft: false
---
```

---

## 9. 決策紀錄

| 日期 | 決策 | 理由 |
|---|---|---|
| 2026-12-05 | Astro 從零開始，不 fork 主題 | 系列優先的資料模型與自訂視覺是核心 |
| 2026-12-05 | 中文用系統字，只自架等寬字 | 中文 web font 太大，影響首次載入 |
| 2026-12-05 | 等寬字只用於 metadata 層 | 等寬字沒有中文字形，混排不整齊 |
| 2026-12-05 | `series` 獨立成 collection | 系列資料只存一處，引用在 build 時校驗 |
| 2026-12-05 | 網址不含章節數字 | 調整章節順序不會讓連結失效 |
| 2026-12-05 | 原生 View Transitions，不用 ClientRouter | 不需要處理 script 重新初始化的問題 |
| 2026-12-05 | Mermaid、自動 OG 圖延後 | 成本高、非核心 |
| 2026-12-05 | 筆記維持 Markdown/MDX + 元件，不手寫 HTML | 全站風格一致、可維護；互動靠元件重複使用 |
| 2026-12-05 | 讀者回饋用 giscus，不做勘誤表單 | 零後端、免費；技術讀者多半有 GitHub 帳號 |
| 2026-12-05 | 不做 About / Now 頁面 | 首頁介紹已足夠，之後需要再加 |
| 2026-12-05 | 站名直接用 `weilingchen.fyi` | 簡短，與網域一致 |
| 2026-12-05 | Repo 公開 | 內容本來就公開；giscus 也需要 public repo |
| 2026-12-05 | Markdown 用 `unified()`，不用 Astro 7 預設的 Sätteri | Sätteri 能解析公式但不跑 rehype-katex；unified 是官方保留的 remark/rehype 路線 |
| 2026-12-05 | KaTeX CSS 在所有筆記頁載入，拿掉 `math` 欄位 | 所有筆記共用一個路由，CSS 無法依頁面條件載入；字型只在使用時下載 |
| 2026-12-05 | 互動示範用原生 JS，圖表 build 時算成 SVG | 不引入 UI framework 與圖表 library，筆記頁 gzip 後約 35 KB |
| 2026-12-05 | 投影片圖片改用元件重繪 | 避免在 public repo 放有版權的截圖；重繪後也能跟著深淺色切換 |
| 2026-12-05 | tags 導覽先隱藏，Phase 3 再加回 | 標籤頁還沒做，避免連到 404 |
| 2026-12-05 | 搜尋用 Pagefind JS API + 自製 dialog，不用 Default UI | 樣式與鍵盤操作跟全站一致，可直接跳到段落 |
| 2026-12-05 | RSS 輸出全文，用 Astro container API 渲染 MDX | 閱讀器能看完整筆記；互動示範換成連回網站的連結 |
| 2026-12-05 | OG 圖先用全站共用的一張靜態圖（sharp 腳本產生） | 每篇動態產生的成本不值得，之後有需要再做 |
| 2026-12-05 | KaTeX 的 MathML 不進搜尋索引 | 否則摘要會出現原始 TeX |
| 2026-12-05 | CI 只做 check + build，部署交給 Cloudflare | 部署設定在 Phase 4 |
| 2026-12-05 | 閱讀進度條用 CSS scroll-driven animation | 不用 JS；Firefox 等不支援的瀏覽器不顯示，不影響閱讀 |
| 2026-12-05 | 鍵盤導覽 `j/k` 跳 h2、`[` `]` 換章 | 以段落為單位比逐行捲動實用；換章沿用上下篇連結 |
| 2026-12-05 | 作業頁先設計、之後再實作；作業是 `kind: lab` 的筆記 | 跟講課排在同一系列，搜尋、RSS、標籤不用改 |
| 2026-12-05 | 部署用 Workers Static Assets，不用 Pages、不用 adapter | Cloudflare 新專案的建議做法；純靜態不需要 Worker 程式 |
| 2026-12-05 | `www` 用 Redirect Rule 導向根網域 | 靜態資源 `_redirects` 不支援依主機名稱導向；不為此寫 Worker 程式 |
| 2026-12-05 | 暫不加 CSP | KaTeX、giscus、inline script 要逐一列白名單，風險高、效益低 |
| 2026-12-05 | 分享標題（og/twitter）不加站名後綴 | `og:site_name` 已顯示網域；原標題 62 字元會被 X、LinkedIn 截斷 |
| 2026-12-05 | 筆記以 Applied AI Agent Architect 為視角整理，每節附「Agent 視角」 | 只記需要懂的重點與示範，連到 LLM／Agent 實務 |
| 2026-12-05 | 外部資料只引用短句（`<Cite>`），其餘改寫；投影片重畫成元件 | repo 公開，避免轉載受版權保護的內容 |

## 10. 待決定事項

- [ ] Accent 色是否維持 teal（備選：琥珀色 `#B45309` / `#FBBF24`）
- [ ] 要不要做英文版（目前：不做）

