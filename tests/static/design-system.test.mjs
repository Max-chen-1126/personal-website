// Design-system invariants: tokens, contrast, motion, zero-framework JS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { contrast, read, report, root, walk } from '../helpers.mjs';

const css = read('src/styles/global.css');
function tokens(selector) {
  const block = css.slice(css.indexOf(selector)).match(/\{([^}]*)\}/)[1];
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, k, v]) => [k, v.toLowerCase()]));
}
const light = tokens(':root {');
const dark = tokens(":root[data-theme='dark'] {");
const noJsDark = tokens(':root:not([data-theme]) {');

test('text tokens meet WCAG AA (4.5:1) on both backgrounds, in both themes', () => {
  const bad = [];
  for (const [name, t] of [['light', light], ['dark', dark]])
    for (const fg of ['fg', 'fg-muted', 'accent', 'warn'])
      for (const bg of ['bg', 'bg-subtle']) {
        const r = contrast(t[fg], t[bg]);
        if (r < 4.5) bad.push(`${name}: --${fg} on --${bg} = ${r.toFixed(2)}:1`);
      }
  report(bad, 'adjust the token in src/styles/global.css until every pair is ≥ 4.5:1.');
});

test('no-JS dark fallback matches the dark theme', () => {
  assert.deepEqual(noJsDark, dark, 'the prefers-color-scheme fallback in global.css drifted from :root[data-theme=dark]');
});

test('theme-color meta tags match --bg', () => {
  const layout = read('src/layouts/BaseLayout.astro');
  assert.match(layout, new RegExp(`theme-color" content="${light.bg}" media="\\(prefers-color-scheme: light\\)`, 'i'));
  assert.match(layout, new RegExp(`theme-color" content="${dark.bg}" media="\\(prefers-color-scheme: dark\\)`, 'i'));
});

const styled = [...walk('src/components'), ...walk('src/layouts'), ...walk('src/pages')].filter((f) => f.endsWith('.astro'));

test('components use design tokens, not colour literals', () => {
  const bad = [];
  for (const f of styled)
    read(f).split('\n').forEach((line, i) => {
      if (/lint-allow-color|name="theme-color"/.test(line)) return;
      const code = line.replace(/href="#[^"]*"/g, '');
      const m = code.match(/#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b(?![\w-])|\b(rgba?|hsla?)\(/i);
      if (m) bad.push(`${f}:${i + 1}: ${m[0]}`);
    });
  report(bad, 'use var(--fg|--fg-muted|--bg|--bg-subtle|--border|--accent|--warn) or color-mix() of them so dark mode follows; a genuine exception (e.g. a canvas fallback) gets a `lint-allow-color: <reason>` comment on the same line.');
});

test('every animation and transition honours prefers-reduced-motion', () => {
  const rm = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  for (const prop of ['animation-duration', 'transition-duration', 'scroll-behavior'])
    assert.match(rm, new RegExp(prop), `global.css reduced-motion block must override ${prop} for all elements`);
  assert.match(rm, /\*,\s*\n?\s*\*::before,\s*\n?\s*\*::after/, 'the reduced-motion override must target *, *::before, *::after');
});

test('motion is 150–200ms', () => {
  const bad = [];
  for (const f of [...styled, 'src/styles/global.css'])
    read(f).split('\n').forEach((line, i) => {
      if (!/transition|animation/.test(line) || /reduced|0\.01ms/.test(line)) return;
      for (const [, ms] of line.matchAll(/(\d+)ms/g)) if (+ms < 150 || +ms > 200) bad.push(`${f}:${i + 1}: ${ms}ms`);
    });
  report(bad, 'keep UI motion between 150ms and 200ms with ease-out.');
});

test('no UI framework, chart library or hydrated islands', () => {
  const pkg = JSON.parse(read('package.json'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const banned = /^(react|react-dom|preact|vue|svelte|solid-js|lit|@astrojs\/(react|preact|vue|svelte|solid-js|lit|alpinejs)|alpinejs|chart\.js|d3|d3-.*|echarts|plotly\.js.*|recharts|apexcharts|highcharts|mermaid)$/;
  const bad = deps.filter((d) => banned.test(d));
  for (const f of styled) read(f).split('\n').forEach((l, i) => /\bclient:\w+/.test(l) && bad.push(`${f}:${i + 1}: client: directive`));
  report(bad, 'interactive demos are .astro components with a plain <script>; charts are computed to SVG at build time (src/utils/plot.ts).');
});

test('only one KaTeX copy (CSS version = renderer version)', () => {
  assert.ok(
    !existsSync(join(root, 'node_modules/rehype-katex/node_modules/katex')),
    'rehype-katex resolved its own katex; set `katex` in package.json to the version rehype-katex wants',
  );
});
