#!/usr/bin/env node
// Scaffold a new note: `npm run new` (interactive) or
// `npm run new -- --series mit-6s191 --order 2 --title "Deep Sequence Modeling" --slug deep-sequence-modeling`
// Every flag is optional; anything missing is asked for. The note starts as a draft.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { parse as parseYaml } from 'yaml';

const root = new URL('..', import.meta.url).pathname;
const SERIES_DIR = join(root, 'src/content/series');
const NOTES_DIR = join(root, 'src/content/notes');

const { values: flags } = parseArgs({
  options: {
    series: { type: 'string' },
    order: { type: 'string' },
    title: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    tags: { type: 'string' },
    video: { type: 'string' },
    slides: { type: 'string' },
    yes: { type: 'boolean', short: 'y' }, // accept defaults for anything not given
  },
});

const rl = createInterface({ input: process.stdin, output: process.stdout });
// Read answers line by line (rl.question drops lines when stdin is piped).
const lines = rl[Symbol.asyncIterator]();
async function prompt(text) {
  process.stdout.write(text);
  const { value, done } = await lines.next();
  if (done) fail('輸入中斷');
  if (!process.stdin.isTTY) process.stdout.write(`${value}\n`);
  return value;
}
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const cyan = (s) => `\x1b[36m${s}\x1b[0m`;

/** Use the flag if given; with --yes take the default; otherwise prompt. */
async function ask(label, { flag, fallback = '', required = false, check } = {}) {
  let value = flag;
  while (true) {
    if (value === undefined) {
      if (flags.yes) value = fallback; // required with no fallback → fails below instead of prompting
      else {
        const hint = fallback ? dim(` (${fallback})`) : required ? '' : dim(' (可留空)');
        value = (await prompt(`${cyan('?')} ${label}${hint}: `)).trim() || fallback;
      }
    }
    const error = required && !value ? '必填' : check?.(value);
    if (!error) return value;
    if (flags.yes || flag !== undefined) fail(`${label}：${error}`);
    console.log(`  ${error}`);
    value = undefined;
  }
}

function fail(msg) {
  console.error(`\x1b[31m✗\x1b[0m ${msg}`);
  process.exit(1);
}

const isUrl = (v) => {
  if (!v) return;
  try {
    new URL(v);
  } catch {
    return '不是有效的網址';
  }
};

function slugify(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Orders already used by notes in a series folder (read from frontmatter). */
function usedOrders(seriesId) {
  const dir = join(NOTES_DIR, seriesId);
  if (!existsSync(dir)) return new Map();
  const used = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = entry.isDirectory()
      ? ['index.mdx', 'index.md'].map((f) => join(dir, entry.name, f)).find(existsSync)
      : /\.mdx?$/.test(entry.name) && join(dir, entry.name);
    if (!file) continue;
    const order = readFileSync(file, 'utf8').match(/^order:\s*(\d+)\s*$/m)?.[1];
    if (order) used.set(Number(order), relative(root, file));
  }
  return used;
}

// ── series ───────────────────────────────────────────────────────────────────
const allSeries = readdirSync(SERIES_DIR)
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ id: f.replace(/\.yaml$/, ''), ...parseYaml(readFileSync(join(SERIES_DIR, f), 'utf8')) }));

// No default series: a silent fallback once put a standalone note into the first course.
if (flags.series === undefined && flags.yes) fail('--yes 需要搭配 --series：系列 id，或 0 表示獨立文章');
if (flags.series === undefined) {
  console.log('\n系列：');
  allSeries.forEach((s, i) => console.log(`  ${i + 1}) ${s.id} ${dim(s.shortTitle ?? s.title)}`));
  console.log(`  0) ${dim('不屬於任何系列（獨立文章）')}`);
}
const seriesAnswer = await ask('選擇系列（編號或 id）', {
  flag: flags.series,
  required: true,
  check: (v) =>
    v === '0' || allSeries.some((s) => s.id === v) || allSeries[Number(v) - 1]
      ? undefined
      : '找不到這個系列',
});
const series =
  seriesAnswer === '0' ? undefined : (allSeries.find((s) => s.id === seriesAnswer) ?? allSeries[Number(seriesAnswer) - 1]);

// ── order ────────────────────────────────────────────────────────────────────
let order;
let outlineTitle;
if (series) {
  const used = usedOrders(series.id);
  const outline = series.outline ?? [];
  const nextOrder =
    outline.map((o) => o.order).find((o) => !used.has(o)) ?? Math.max(0, ...used.keys(), ...outline.map((o) => o.order)) + 1;
  if (!flags.yes && flags.order === undefined && outline.length) {
    console.log('\n章節：');
    for (const o of outline) {
      const mark = used.has(o.order) ? dim('✓ 已寫') : '';
      console.log(`  ${String(o.order).padStart(2, '0')} ${o.title} ${mark}`);
    }
  }
  order = Number(
    await ask('第幾章', {
      flag: flags.order,
      fallback: String(nextOrder),
      check: (v) => {
        if (!/^\d+$/.test(v) || Number(v) < 1) return '請輸入正整數';
        if (used.has(Number(v))) return `第 ${v} 章已經有筆記：${used.get(Number(v))}`;
      },
    }),
  );
  outlineTitle = outline.find((o) => o.order === order)?.title;
  if (outlineTitle) console.log(dim(`  大綱上的章名：${outlineTitle}`));
}

// ── metadata ────────────────────────────────────────────────────────────────
const title = await ask('標題', { flag: flags.title, fallback: outlineTitle, required: true });
const slug = await ask('網址 slug', {
  flag: flags.slug,
  fallback: slugify(title),
  required: true,
  check: (v) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? undefined : '只能用小寫英數字和 -'),
});
const description = await ask('一句話描述', { flag: flags.description });
const tags = (await ask('標籤（逗號分隔）', { flag: flags.tags }))
  .split(/[,，]/)
  .map((t) => slugify(t))
  .filter(Boolean);
const video = series?.kind === 'course' ? await ask('影片網址', { flag: flags.video, check: isUrl }) : flags.video;
const slides = series?.kind === 'course' ? await ask('投影片網址', { flag: flags.slides, check: isUrl }) : flags.slides;
rl.close();

// ── write ───────────────────────────────────────────────────────────────────
const dir = join(NOTES_DIR, series ? series.id : 'standalone'); // tests/static/content.test.mjs
const file = join(dir, series ? `${String(order).padStart(2, '0')}-${slug}.mdx` : `${slug}.mdx`);
if (existsSync(file)) fail(`檔案已存在：${relative(root, file)}`);

const q = (s) => JSON.stringify(s); // YAML-safe double-quoted string
const frontmatter = [
  '---',
  `title: ${q(title)}`,
  `description: ${q(description || 'TODO：一句話說明這篇在講什麼。')}`,
  `date: ${today()}`,
  series && `series: ${series.id}`,
  series && `order: ${order}`,
  `tags: [${tags.join(', ')}]`,
  video && `video: ${video}`,
  slides && `slides: ${slides}`,
  'draft: true',
  '---',
]
  .filter(Boolean)
  .join('\n');

const rel = (p) => relative(dir, join(root, p));
const imports = [
  `import Callout from '${rel('src/components/mdx/Callout.astro')}';`,
  `import Recall from '${rel('src/components/mdx/Recall.astro')}';`,
  video && `import Timestamp from '${rel('src/components/mdx/Timestamp.astro')}';`,
]
  .filter(Boolean)
  .join('\n');

const sources = [
  video && `- [課程影片](${video})`,
  slides && `- [官方投影片](${slides})`,
  series?.source?.url && `- [${series.source.name}](${series.source.url})`,
].filter(Boolean);

const body = `
${imports}

<Callout type="summary" title="一句話總結">
TODO
</Callout>

<Callout type="tip" title="為什麼 Agent Architect 要懂這些">
TODO：這一講和 LLM／Agent 實務的關係。
</Callout>

## 第一個主題

${video ? '<Timestamp at="0:00" />' : ''}TODO（用自己的話寫；引用外部來源只用 <Cite> 引一兩句）

## 重點整理：Agent Architect 版

| 這一講的概念 | 在 LLM / Agent 工作裡的樣子 |
|---|---|
| TODO | TODO |

## 自我檢核

先遮住答案，再用紙筆或口頭推導。

<div class="not-prose my-6">

<Recall q="TODO：問題">
TODO：答案
</Recall>

</div>

## 參考資料與引用

${sources.length ? sources.join('\n') : '- TODO'}
`;

mkdirSync(dir, { recursive: true });
writeFileSync(file, `${frontmatter}\n${body}`);

console.log(`\n\x1b[32m✓\x1b[0m 已建立 ${relative(root, file)}`);
console.log(dim('  草稿（draft: true）只在 npm run dev 出現；寫完把 draft 改成 false 再 commit。'));
