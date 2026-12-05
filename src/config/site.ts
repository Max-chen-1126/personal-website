export type SiteLink = { label: string; href: string };

export const SITE = {
  url: 'https://weilingchen.fyi',
  title: 'weilingchen.fyi',
  description: 'Max 的學習筆記：公開課與讀書的系列整理，主題涵蓋 Cloud / AI / Dev。',
  author: 'Max',
  intro: "Hi 👋, I'm Max — a SWE & consultant from Taiwan, currently building Generative AI projects.",
  bio: '目前一邊接案、一邊攻讀碩士。這裡整理我的學習筆記與實作紀錄，主題涵蓋 Cloud / AI / Dev。',
  lang: 'zh-Hant',
  repo: 'https://github.com/Max-chen-1126/personal-website',
  links: [
    { label: 'GitHub', href: 'https://github.com/Max-chen-1126' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/maxchen1126/' },
    { label: 'Email', href: 'mailto:hi@weilingchen.fyi' },
    { label: 'RSS', href: '/rss.xml' },
  ] satisfies SiteLink[],
  nav: [
    { label: 'series', href: '/series/' },
    { label: 'tags', href: '/tags/' },
  ] satisfies SiteLink[],
} as const;
