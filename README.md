# weilingchen.fyi

Max 的個人網站：簡短的自我介紹，加上公開課與讀書的系列學習筆記。主題涵蓋 Cloud / AI / Dev。

🌐 https://weilingchen.fyi （建置中）

> **設計與開發規劃請見 [DESIGN.md](DESIGN.md)** —— 技術選型、內容模型、視覺規範、開發階段都以那份文件為準。

## 狀態

Phase 1（骨架與設計系統）、Phase 2（內容模型與閱讀體驗）、Phase 3（搜尋、RSS、SEO、標籤、留言、CI）已完成，網站已部署到 [weilingchen.fyi](https://weilingchen.fyi)（Cloudflare Workers）。第一個系列是 MIT 6.S191。進度見 [DESIGN.md §6](DESIGN.md#6-開發階段以完成條件驗收)。

## 技術棧

- [Astro 7](https://astro.build)（純靜態輸出）+ TypeScript
- Tailwind CSS v4 + Typography
- Expressive Code（程式碼）、KaTeX（數學）、Pagefind（全站搜尋）
- giscus（留言，存在本 repo 的 GitHub Discussions）
- 部署：GitHub → Cloudflare

## 內容結構

```text
src/content/
├── series/<series>.yaml              # 一個系列（課程 / 書籍 / 主題）
└── notes/
    ├── <series>/<NN>-<slug>.mdx      # 系列中的一章（NN 只用於排序，不會出現在網址）
    └── standalone/<slug>.mdx         # 不屬於系列的單篇筆記

src/components/
├── mdx/                              # 通用筆記元件：Callout、Details、Recall、Timestamp、Figure
└── demos/                            # 課程專屬圖表與互動示範
```

## 本地開發

需要 Node.js 22 以上。

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 輸出到 dist/
npm run preview    # 預覽 build 結果（搜尋功能只在這裡可用）
npm run check      # TypeScript / Astro 型別檢查
npm run new        # 建立新筆記（草稿）
```

## 注意事項

這是 public repo。請勿 commit 憑證、個人聯絡資訊、有版權的原始教材，詳見 [DESIGN.md §7.2](DESIGN.md#72-public-repo-規範)。

## License

- 程式碼：MIT
- 筆記內容（`src/content/`）：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
