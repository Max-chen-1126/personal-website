# weilingchen.fyi

Max 的個人網站：簡短的自我介紹，加上公開課與讀書的系列學習筆記。主題涵蓋 Cloud / AI / Dev。

🌐 https://weilingchen.fyi （建置中）

> **設計與開發規劃請見 [DESIGN.md](DESIGN.md)** —— 技術選型、內容模型、視覺規範、開發階段都以那份文件為準。

## 狀態

規劃完成，尚未開始實作。目前在 Phase 1（專案骨架與設計系統），進度見 [DESIGN.md §6](DESIGN.md#6-開發階段以完成條件驗收)。

## 技術棧

- [Astro](https://astro.build)（純靜態輸出）+ TypeScript
- Tailwind CSS v4 + Typography
- Expressive Code（程式碼）、KaTeX（數學）、Pagefind（全站搜尋）
- giscus（留言，存在本 repo 的 GitHub Discussions）
- 部署：GitHub → Cloudflare

## 內容結構

```text
src/content/
├── series/<series>.yaml              # 一個系列（課程 / 書籍 / 主題）
└── notes/
    ├── <series>/<NN>-<slug>.md       # 系列中的一章（NN 只用於排序，不會出現在網址）
    └── standalone/<slug>.md          # 不屬於系列的單篇筆記
```

## 本地開發

> 以下指令在 Phase 1 建立專案後才可使用。

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 輸出到 dist/
npm run preview    # 預覽 build 結果（搜尋功能只在這裡可用）
```

## 注意事項

這是 public repo。請勿 commit 憑證、個人聯絡資訊、有版權的原始教材，詳見 [DESIGN.md §7.2](DESIGN.md#72-public-repo-規範)。

## License

- 程式碼：MIT
- 筆記內容（`src/content/`）：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
