export type SiteLink = { label: string; href: string };

export const SITE = {
  url: 'https://weilingchen.fyi',
  title: 'weilingchen.fyi',
  description: 'Max 上公開課與讀書時整理的中文筆記，依課程章節排列。',
  author: 'Max',
  intro: "Hi, I'm Max — a SWE & consultant from Taiwan.",
  lang: 'zh-Hant',
  repo: 'https://github.com/Max-chen-1126/personal-website',
  /**
   * giscus comments (stored in this repo's GitHub Discussions). Comments stay hidden until `categoryId` is set:
   * enable Discussions on the repo, install https://github.com/apps/giscus, then copy the
   * category ID from https://giscus.app.
   */
  giscus: {
    repo: 'Max-chen-1126/personal-website',
    repoId: 'R_kgDOWHhXFQ',
    category: 'Comments',
    categoryId: 'DIC_kwDOWHhXFc4DMtr3',
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/Max-chen-1126' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/maxchen1126/' },
    { label: 'Email', href: 'mailto:hi@weilingchen.fyi' },
  ] satisfies SiteLink[],
  nav: [
    { label: '系列', href: '/series/' },
    { label: '標籤', href: '/tags/' },
  ] satisfies SiteLink[],
} as const;
