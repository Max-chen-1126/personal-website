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

## 1. 對 Gemini 建議的評估

整體方向是對的（Astro + Tailwind + Content Collections + Pagefind + Cloudflare），以下是需要修正或補強的地方。

| # | Gemini 的建議 | 問題 | 調整後 |
|---|---|---|---|
| 1 | `src/content/config.ts` | 這是 Astro 4 以前的寫法。Astro 5 起改用 Content Layer，設定檔是 `src/content.config.ts`，搭配 `glob()` loader。 | 用 `src/content.config.ts` + `glob()` loader。 |
| 2 | 系列靠「資料夾」+ frontmatter `series` 欄位分組 | 同一個資訊存兩處，容易不一致；而且系列本身的資料（課程名稱、原始連結、講者、狀態、簡介）沒有地方放。 | 拆成兩個 collection：`series`（系列本身的資料）與 `notes`（章節）。章節用 `reference('series')` 指向系列，Astro 會在 build 時檢查引用是否存在。 |
| 3 | 檔名 `01-intro.md` 直接當網址 | 之後要插入或調整章節順序，網址就跟著變，舊連結會壞。 | 順序寫在 frontmatter 的 `order`；網址用不含數字的 slug（檔名前綴的數字只用來讓編輯器排序，產生網址時去掉）。 |
| 4 | 標題、導覽列都用 JetBrains Mono | 等寬字型沒有中文字形，中文標題會 fallback 到別的字型，同一行裡中英字寬和字重對不上，反而顯得凌亂。 | 等寬字只用在「metadata 層」：導覽列、日期、標籤、章節編號、程式碼、Quick Links。標題和內文用 sans。Geek 感來自細節，不需要整頁都是等寬字。 |
| 5 | 以 Web Font 載入 Noto Sans TC | 完整的中文字型檔有好幾 MB，第一次載入很慢，字型換上來時版面也會跳動。 | 中文優先用系統字（macOS/iOS：PingFang TC；Windows：Microsoft JhengHei），Noto Sans TC 只當最後的 fallback。只自架 JetBrains Mono（woff2 可變字重，約 100KB），並且 preload。 |
| 6 | 「暖紙白 `#FAFAFA`」 | `#FAFAFA` 是中性灰白，不是暖色，描述與色碼不符（不影響使用，只是要選定一個）。 | 見 §3.2 色彩 token，選定一個偏暖的白並驗證對比度。 |
| 7 | 自己做複製按鈕、語言標籤 | 會重造輪子，而且要自己處理深淺色兩套語法高亮。 | 用 **Expressive Code**（`astro-expressive-code`）：內建複製按鈕、語言／檔名標籤、行號標示、diff 標示、深淺雙主題。 |
| 8 | Mermaid「原生渲染」 | 在瀏覽器端執行的 mermaid 套件超過 1MB；要在 build 時渲染又需要 headless browser，在 Cloudflare 的建置環境不好跑。 | 延到 Phase 4（選配）。做法：只在有 Mermaid 區塊的頁面才 lazy-load。第一版先用圖片或 ASCII 圖代替。 |
| 9 | Phase 3 用 45 分鐘做自動 OG 圖 | 用 satori 產生 OG 圖時要嵌入中文字型（又是字型檔過大的問題），還要調整版面，45 分鐘不夠。 | 先用一張全站共用的 OG 圖；自動產生 OG 圖延到 Phase 4。 |
| 10 | 圖片放 `public/images/` | `public/` 底下的檔案不會經過最佳化（不轉 webp、不產生 srcset），而且圖片離筆記很遠，不好管理。 | 圖片和筆記放在同一個資料夾，用相對路徑引用，交給 Astro 的 `<Image>` 管線處理。 |
| 11 | 沒有提到換頁時的流暢度 | 「交互流暢」最直接的感受來自換頁。 | 用瀏覽器原生的跨文件 View Transitions（只需 CSS `@view-transition`），加上 Astro 的 hover prefetch。不用 `<ClientRouter>`，因為它會讓深色模式腳本與 Pagefind 在換頁後必須重新初始化，容易出 bug。 |
| 12 | Pagefind 搜尋 | 方向正確，但有兩個沒提到的地方：(a) 中文斷詞要求 `<html lang="zh-Hant">`；(b) Pagefind 在 build 之後才建索引，`astro dev` 時搜尋沒有資料。 | 加上 `lang` 屬性；本地要測搜尋時用 `npm run build && npm run preview`（或改用 `astro-pagefind` integration）。 |
| 13 | 時程估算 | 整體偏樂觀，尤其是 Phase 2（內容模型 + 4 種頁面 + KaTeX + TOC）。 | 改為以「完成條件」驗收，不以時間驗收（見 §6）。 |
| 14 | 遺漏的項目 | — | 補上：sitemap、`draft` 欄位、`updated` 日期、閱讀時間、系列進度（3/12）、標籤頁、404 頁、Cloudflare Web Analytics、`hi@weilingchen.fyi` 的 Email Routing、無障礙（skip link、focus ring、reduced motion）。 |

**Gemini 做對、照單全收的部分**：Astro 的零 JS 預設、Content Collections 的型別校驗、行高約 1.75 與 65ch 左右的行寬、深色模式採用接近 GitHub Dark 的低對比配色、浮動 TOC 並在捲動時高亮目前章節、`Cmd/Ctrl + K` 開啟搜尋、系列上下篇導覽、KaTeX、個人資料集中在 `site.ts`。

### 1.1 參考站 xavierforge.dev 觀察

- 看起來是 Astro（從 `/_astro/` 資產路徑判斷），版型與 AstroPaper 主題很像：首頁依序是自我介紹、Find me on、Pinned Posts、依年份排列的文章列表。
- 系列做法：開一篇「系列總覽文」，裡面列出各講，每篇文章再附上系列清單並以粗體標示當前篇。**系列不是一級概念**，只是靠文章互相連結。
- 我們的差異化：把 Series 做成一級的資料模型，自動產生總覽頁、進度、上下篇，不用手動維護清單。

### 1.2 從零開始 vs. Fork AstroPaper

**決定：從零開始（最小的 Astro 專案），但參考 AstroPaper 的實作細節。**
理由：本站的核心是「系列優先」的資料模型和自訂的視覺語言。Fork AstroPaper 雖然一開始很快，但它是以 posts 為中心設計的，要改成 series 結構、再換掉整套樣式，花的時間不會比從頭寫少，還會留下一堆用不到的程式碼。

---

## 2. 技術選型

| 範疇 | 選擇 | 備註 |
|---|---|---|
| 框架 | Astro（初始化時用最新穩定版） | 純靜態輸出（`output: 'static'`） |
| 語言 | TypeScript（strict） | `astro check` 放進 CI |
| 樣式 | Tailwind CSS v4 + `@tailwindcss/typography` | v4 透過 `@tailwindcss/vite` 安裝，設定寫在 CSS 的 `@theme`；用 `@plugin "@tailwindcss/typography"` 載入 |
| 內容 | Content Layer（`glob()` loader）+ Markdown/MDX | MDX 用於需要嵌入元件的文章 |
| 程式碼高亮 | `astro-expressive-code` | 深淺雙主題；複製按鈕 |
| 數學 | `remark-math` + `rehype-katex` | KaTeX CSS 只在含公式的頁面載入 |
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
| `Cmd/Ctrl + K` 搜尋 | Pagefind UI 包在 `<dialog>` 裡 | P2 |
| 閱讀進度條（頁首細線） | `scroll` + `requestAnimationFrame` | P2 |
| 標題錨點 `#` | `rehype-autolink-headings` | P2 |
| 鍵盤導覽 `j/k` 或 `←/→` 切換上下篇 | 小段 script | P3 |

- **所有動畫遵守 `prefers-reduced-motion`**。
- 動畫時間 150–200ms，`ease-out`。

### 3.5 內容元件（MDX）—— 取代手寫 HTML

**決定：筆記原始檔維持 Markdown / MDX，不為每篇手寫 HTML。** 需要豐富呈現時，用一組統一風格的 MDX 元件。工作流程：作者提供 Markdown → Claude 轉成 MDX，在適當位置插入元件。

為什麼不手寫 HTML：
- 樣式會漂移：每篇各自寫 HTML，改一次全站風格就得逐篇修。
- TOC、搜尋、RSS、閱讀時間都依賴結構化內容；手寫 HTML 要自己維持結構。
- 一篇幾千字的 HTML 很難再回頭修改；Markdown 自己就能改。
- 互動效果寫成元件可以重複使用，不必每篇重做。

| 元件 | 用途 | JS |
|---|---|---|
| `<Figure>` | 圖片 + 圖說 + 點擊放大；經 Astro `<Image>` 最佳化 | 放大功能少量 JS |
| `<Callout type="note\|tip\|warn\|mistake">` | 重點、常見誤解 | 無 |
| `<Compare>` | 左右對照（A vs B、before/after） | 無 |
| `<Steps>` | 推導或流程的編號步驟 | 無 |
| `<Details>` | 可折疊的證明、補充 | 無 |
| `<Chart>` | 資料圖表；優先在 build 時輸出 SVG，需要 hover 時才載入圖表 library | `client:visible` |
| `<Demo>` | 互動示範（滑桿調參數、動畫演示演算法） | `client:visible` |
| `<Embed>` | 嵌入獨立的 HTML 小作品（iframe，與文章樣式隔離） | iframe |

原則：
- 互動元件一律用 `client:visible`，捲到才載入，不拖慢首屏。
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
├── astro.config.mjs
├── src/
│   ├── content.config.ts        # collection 定義（Astro 5+ 的位置）
│   ├── config/
│   │   └── site.ts              # 個人資料、Quick Links
│   ├── content/
│   │   ├── series/
│   │   │   └── mit-6s191.yaml   # 系列資料
│   │   └── notes/
│   │       ├── mit-6s191/
│   │       │   ├── 01-intro/
│   │       │   │   ├── index.md
│   │       │   │   └── fig-1.png   # 圖片與筆記放在一起
│   │       │   └── 02-cnn.md
│   │       └── standalone/
│   │           └── some-thought.md
│   ├── components/              # ThemeToggle, Search, Toc, SeriesNav, SeriesProgress, SEO, QuickLinks
│   ├── layouts/                 # BaseLayout, NoteLayout
│   ├── pages/
│   ├── styles/global.css        # Tailwind + design tokens
│   └── utils/                   # 系列排序、上下篇、閱讀時間
└── public/                      # 只放 favicon、robots.txt、共用 OG 圖
```

### 4.3 內容模型（`src/content.config.ts`）

```ts
import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const series = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/series' }),
  schema: z.object({
    title: z.string(),                       // "MIT 6.S191 Intro to Deep Learning"
    description: z.string(),
    kind: z.enum(['course', 'book', 'topic']),
    source: z.object({                       // 原始課程 / 書籍
      name: z.string(),
      url: z.string().url().optional(),
      author: z.string().optional(),
    }).optional(),
    status: z.enum(['planned', 'ongoing', 'completed', 'paused']),
    totalChapters: z.number().int().optional(), // 用來顯示 3/12 進度
    startedAt: z.coerce.date().optional(),
  }),
});

const notes = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/notes',
    // 去掉檔名前綴的數字：mit-6s191/01-intro → mit-6s191/intro
    generateId: ({ entry }) =>
      entry.replace(/\.(md|mdx)$/, '').replace(/\/index$/, '').replace(/(^|\/)\d+-/g, '$1'),
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),                 // 必填：用於 SEO 與列表摘要
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    series: reference('series').optional(),
    order: z.number().int().optional(),      // 系列內的順序
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),       // production build 時排除
    math: z.boolean().default(false),        // 是否載入 KaTeX CSS
    cover: image().optional(),
  }).refine((d) => !d.series || d.order !== undefined, {
    message: '屬於系列的筆記必須有 order',
  }),
});

export const collections = { series, notes };
```

> `math` 欄位也可以改成在 remark plugin 裡自動偵測；第一版先手動標記，比較簡單。

### 4.4 個人設定（`src/config/site.ts`）

```ts
export const SITE = {
  url: 'https://weilingchen.fyi',
  title: 'weilingchen.fyi',   // 站名直接用網域，簡短好記；頁首以等寬字顯示
  author: 'Max',
  intro: "Hi 👋, I'm Max — a SWE & consultant from Taiwan, currently building Generative AI projects.",
  bio: '目前一邊接案、一邊攻讀碩士。這裡整理我的學習筆記與實作紀錄，主題涵蓋 Cloud / AI / Dev。',
  avatar: 'src/assets/avatar.jpg',
  lang: 'zh-Hant',
  links: [
    { label: 'GitHub',   href: 'https://github.com/Max-chen-1126' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/maxchen1126/' },
    { label: 'Email',    href: 'mailto:hi@weilingchen.fyi' },  // 經 Email Routing 轉寄到個人信箱
    { label: 'RSS',      href: '/rss.xml' },
  ],
} as const;
```

- `href` 是空字串的連結**不會顯示**。要新增平台（X、Threads、Resume）就在陣列多加一行。
- Email 用 `hi@weilingchen.fyi` 而不是直接放個人 Gmail：repo 和網站都是公開的，網頁上的信箱會被爬蟲收集；轉寄地址日後也可以隨時換掉或關閉。**上線前要先完成 §7 的 Email Routing 設定，否則這個連結寄出的信會退回。**

---

## 5. 頁面規格

### 首頁 `/`

```text
weilingchen.fyi                               series  tags  ⌘K  ◐
──────────────────────────────────────────────────────────────────
[avatar]  <intro>
          <bio>

[github]  [linkedin]  [email]  [rss]                ← 等寬字、小字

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
- 章節列表：`01 /  標題  ·  日期`；尚未寫的章節（`order` 小於 `totalChapters` 但沒有對應檔案）以灰色顯示「coming soon」—— 選配。

---

## 6. 開發階段（以完成條件驗收）

### Phase 1 — 骨架與設計系統

- [ ] `npm create astro@latest`（minimal、TypeScript strict）
- [ ] Tailwind v4 + typography、design tokens（§3.2）、字型（§3.1）
- [ ] `BaseLayout`：`<html lang="zh-Hant">`、防閃爍主題腳本、頁首、頁尾、skip link
- [ ] `ThemeToggle`（三態）
- [ ] 跨文件 View Transitions + prefetch
- **完成條件**：切換主題、重新整理、換頁都不會閃爍；Lighthouse 四項分數 ≥ 95。

### Phase 2 — 內容模型與閱讀體驗

- [ ] `content.config.ts`（§4.3）＋ 2 個範例系列、5 篇範例筆記（包含程式碼、公式、圖片）
- [ ] 首頁、`/series/`、`/series/[series]/`、筆記內頁
- [ ] Expressive Code、KaTeX、標題錨點
- [ ] 基礎 MDX 元件：`<Figure>`、`<Callout>`、`<Details>`（§3.5）
- [ ] TOC（捲動高亮）、上下篇、系列進度
- [ ] `draft` 篇章在 production 時排除
- **完成條件**：新增一篇筆記只需要建一個 md 檔；frontmatter 寫錯時 build 會失敗並顯示清楚的錯誤；手機版閱讀舒適。

### Phase 3 — 搜尋、SEO、上線準備

- [ ] Pagefind + `Cmd/Ctrl + K` dialog（確認中文搜尋可用）
- [ ] RSS（全文）、sitemap、`<SEO>`（canonical、OG、共用 OG 圖）
- [ ] 標籤頁、404 頁
- [ ] giscus 留言 + 「在 GitHub 上建議修改」連結（§7.1）
- [ ] GitHub Actions：`astro check` + build
- **完成條件**：搜尋中文關鍵字能找到內容；在 opengraph.xyz 之類的工具預覽分享卡片正常。

### Phase 4 — 部署與網域

見 §7。**完成條件**：`https://weilingchen.fyi` 可以連上，`www` 會導向根網域，push 到 `main` 會自動部署，PR 會產生預覽網址。

### Phase 5 — 選配增強（上線後依需求再做）

- [ ] 每篇文章自動產生 OG 圖（satori，需要中文字型子集化）
- [ ] Mermaid（lazy-load）
- [ ] 進階 MDX 元件：`<Chart>`、`<Demo>`、`<Compare>`、`<Steps>`、`<Embed>`
- [ ] 閱讀進度條、`j/k` 鍵盤導覽
- [ ] 新增筆記的模板 script（`npm run new`）
- [ ] 與 `course-note-taker` 產生的筆記格式對齊，可以直接貼進來使用

---

## 7. 部署（Cloudflare）

1. 推到 GitHub（public repo，見 §7.2）。
2. Cloudflare Dashboard → **Workers & Pages** → Create → 連結 Git repo。
   - Build command：`npm run build`；Output directory：`dist`
   - 環境變數：`NODE_VERSION` 設為與本地相同的 LTS 版本
   - 註：Cloudflare 近年建議新專案改用 Workers Static Assets，Pages 仍可正常使用。純靜態網站兩者都可以，建立專案時以 Dashboard 預設的流程為準。
3. **Custom domains** 新增 `weilingchen.fyi` 與 `www.weilingchen.fyi`；DNS 在同一個帳號下，CNAME 與 SSL 會自動完成。
4. 用 Redirect Rule 把 `www` 301 導到根網域。
5. **Email Routing**：`hi@weilingchen.fyi` 轉寄到個人信箱，免費（首頁的 Email 連結依賴這一步）。
6. 開啟 **Web Analytics**。
7. 網域已設定 2027-11-05 自動續約，確認付款方式有效即可。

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
# 1. 新增筆記
src/content/notes/<series>/<NN>-<slug>.md   # 有圖片時改用 <NN>-<slug>/index.md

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
math: true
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

## 10. 待決定事項

- [ ] Accent 色是否維持 teal（備選：琥珀色 `#B45309` / `#FBBF24`）
- [ ] 要不要做英文版（目前：不做）

