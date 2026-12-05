# weilingchen.fyi

Max 的個人網站：簡短的自我介紹，加上公開課與讀書的系列學習筆記（Cloud / AI / Dev）。🌐 https://weilingchen.fyi

Astro 7（純靜態）· Tailwind CSS v4 · Expressive Code · KaTeX · Pagefind · giscus · Cloudflare Workers Static Assets

```bash
npm install
npm run dev       # http://localhost:4321
npm run new       # 新增筆記（草稿）
npm run verify    # lint、型別檢查、build、檢查輸出；CI 跑同一套
npm run preview   # 搜尋只在 build 後可用
```

設計意圖與決策見 [DESIGN.md](DESIGN.md)。

## License

- 程式碼：MIT
- 筆記內容（`src/content/`）：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
