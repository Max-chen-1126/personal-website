# weilingchen.fyi：設計意圖

只寫自動檢查抓不到的判斷。能檢查的規則都在 `tests/`（`npm run verify`，失敗時會印出修正方式），實作細節以程式碼為準。

## 目標與非目標

- 首頁是名片：一句話介紹加 Quick Links。主體是以「系列」整理的學習筆記，長文讀起來要舒服。
- 風格克制、細節講究；交互流暢但不搶戲。等寬字只用在 metadata（導覽、日期、標籤、章節編號、程式碼），標題與內文用 sans。
- 零維護：純靜態，push 到 `main` 就部署。
- 不做：CMS／後台、多語系、需要後端的功能（會員、按讚、瀏覽數）、About／Now 頁、勘誤表單（讀者回饋用 giscus）。

## 寫筆記

- 視角：以 Applied AI Agent Architect 的角度整理，只記需要懂的重點。開頭一個「一句話總結」和「為什麼 Agent Architect 要懂這些」，結尾用一張「重點整理：Agent Architect 版」表格把概念對到 LLM／Agent 實務，再接自我檢核（`<Recall>`）和參考資料。
- 用自己的話寫。repo 是公開的：外部來源只用 `<Cite>` 引短句；投影片的圖用元件重畫並註明出處，不放截圖、付費或未公開的教材。
- 不需要互動的段落就用純 Markdown，不硬加元件。新元件等第二篇筆記真的需要時再抽。
- 草稿（`draft: true`）在 GitHub 上看得到；私密的草稿放在 repo 外。

## 元件與互動

- 互動示範是 `src/components/demos/` 的 Astro 元件加原生 `<script>`，同一頁放多個實例也要能運作；圖表在 build 時算成 SVG。
- 只有真正需要互動的地方才載入 script，而且捲到附近才載入（giscus 也是）。

## 已決定、不要重提

| 決定 | 理由 |
|---|---|
| 從零寫，不 fork 主題 | 系列優先的資料模型與自訂視覺是核心 |
| 中文用系統字，只自架 JetBrains Mono | 中文 web font 太大 |
| 原生 View Transitions，不用 `ClientRouter` | 不必處理 script 重新初始化 |
| Markdown 用 `unified()`，不用 Astro 7 預設的 Sätteri | Sätteri 不跑 rehype-katex |
| 搜尋用 Pagefind JS API + 自製 dialog | 樣式和鍵盤操作與全站一致，可跳到段落 |
| RSS 輸出全文，互動示範換成回網站的連結 | 閱讀器能看完整筆記 |
| 全站共用一張 OG 圖 | 每篇動態產生不值得 |
| 暫不加 CSP | KaTeX、giscus、inline script 要逐一列白名單，風險高、效益低 |
| 分享標題不加站名後綴 | `og:site_name` 已顯示網域，長標題會被截斷 |
| Workers Static Assets，不用 Pages、不用 adapter | 純靜態不需要 Worker 程式 |

## 之後可能做

作業頁：作業是 `kind: lab` 的筆記（同系列、依 `order` 排），frontmatter 加 `repo`、`commit`、`colab`；`<RepoCard>` 在 build 時讀 GitHub API（失敗時退回 frontmatter，不讓 build 失敗），`<CodeRef path lines>` 依 `commit` 抓程式碼。其他：每篇 OG 圖、Mermaid（lazy-load）、`<Steps>`、`<Compare>`、`<Embed>`。待決定：accent 是否維持 teal（備選琥珀 `#B45309`／`#FBBF24`）。

## 部署與營運（Cloudflare，不在程式碼裡的部分）

- Workers Builds 連 GitHub：build `npm run build`、deploy `npx wrangler deploy`、非 main 分支 `npx wrangler preview`；專案名必須是 `weilingchen-fyi`。
- `www` 用 Redirect Rule 301 到根網域（DNS `www` A `192.0.2.0` Proxied）；靜態資源的 `_redirects` 不能依主機導向。
- Email Routing：`hi@weilingchen.fyi` 轉寄到個人信箱。Web Analytics 開著（無 cookie）。網域 2027-11-05 自動續約。
- push 後沒更新：Worker 的 **Settings → Builds** 若顯示 disconnected，到 **Manage** 確認 GitHub App 能存取 repo，必要時重新 Connect 再 push。
- 效能分數以 PageSpeed Insights 為準；本機 headless Lighthouse 會多算一支不存在的 script。
- 未完成：第一個 PR 確認 Preview 網址（workers.dev 目前是 Disabled）。
