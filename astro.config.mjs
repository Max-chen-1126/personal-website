// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import expressiveCode from 'astro-expressive-code';
import { unified, rehypeHeadingIds } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import tailwindcss from '@tailwindcss/vite';
import remarkHasMath from './src/utils/remark-has-math.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://weilingchen.fyi',
  output: 'static',
  trailingSlash: 'ignore',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  markdown: {
    // Astro 7 defaults to the native Sätteri pipeline; we keep unified() for
    // remark-math / rehype-katex.
    processor: unified({
      remarkPlugins: [remarkMath, remarkHasMath],
      rehypePlugins: [
        rehypeHeadingIds,
        [rehypeKatex, { strict: false }],
        [
          rehypeAutolinkHeadings,
          {
            behavior: 'prepend',
            properties: {
              className: ['heading-anchor'],
              ariaHidden: 'true',
              tabIndex: -1,
              dataPagefindIgnore: '',
            },
            content: { type: 'text', value: '#' },
          },
        ],
      ],
    }),
  },
  integrations: [
    // Must come before mdx() so code blocks in .mdx are handled too.
    expressiveCode({
      themes: ['github-light', 'github-dark'],
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) => `[data-theme='${theme.type}']`,
      styleOverrides: {
        borderRadius: '0.5rem',
        borderColor: 'var(--border)',
        codeFontFamily: "'JetBrains Mono Variable', ui-monospace, Menlo, monospace",
        uiFontFamily: "'JetBrains Mono Variable', ui-monospace, Menlo, monospace",
        codeFontSize: '0.8125rem',
        codeLineHeight: '1.7',
        frames: {
          shadowColor: 'transparent',
          frameBoxShadowCssValue: 'none',
          editorActiveTabIndicatorTopColor: 'var(--accent)',
          editorActiveTabIndicatorBottomColor: 'transparent',
        },
      },
    }),
    mdx(),
    sitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
