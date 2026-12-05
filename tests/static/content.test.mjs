// Note conventions the Astro schema can't express.
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { notePaths, proseLines, read, readNote, report, walk } from '../helpers.mjs';

const notes = notePaths().map((path) => ({ path, ...readNote(path) }));
const seriesIds = walk('src/content/series').map((p) => p.match(/([^/]+)\.yaml$/)[1]);

test('note files are named <series>/<NN>-<slug>.mdx or standalone/<slug>.mdx', () => {
  const bad = [];
  for (const { path, data } of notes) {
    const rel = path.replace('src/content/notes/', '');
    const m = rel.match(/^([^/]+)\/(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/index)?\.mdx?$/);
    const s = rel.match(/^standalone\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/index)?\.mdx?$/);
    if (s) {
      if (data.series) bad.push(`${path}: standalone note has series: ${data.series}`);
    } else if (!m) bad.push(`${path}: expected <series>/<NN>-<slug>.mdx, <series>/<NN>-<slug>/index.mdx or standalone/<slug>.mdx`);
    else if (data.series !== m[1]) bad.push(`${path}: folder ${m[1]} but series: ${data.series}`);
    else if (Number(m[2]) !== data.order) bad.push(`${path}: file prefix ${m[2]} but order: ${data.order}`);
  }
  report(bad, 'scaffold with `npm run new` (it picks folder, prefix and order); the NN prefix must equal `order`.');
});

test('series folders and outline orders are consistent', () => {
  const bad = [];
  for (const id of seriesIds) {
    const { outline = [] } = parseYaml(read(`src/content/series/${id}.yaml`));
    const seen = new Map();
    for (const n of notes.filter((n) => n.data.series === id)) {
      if (seen.has(n.data.order)) bad.push(`${n.path}: order ${n.data.order} already used by ${seen.get(n.data.order)}`);
      seen.set(n.data.order, n.path);
      if (outline.length && !outline.some((o) => o.order === n.data.order))
        bad.push(`${n.path}: order ${n.data.order} is not in src/content/series/${id}.yaml outline`);
    }
  }
  report(bad, 'each chapter has a unique order that appears in the series outline (add it to the outline first).');
});

test('<Timestamp> needs a `video` in frontmatter', () => {
  const bad = notes.filter((n) => /<Timestamp\b/.test(n.body) && !n.data.video).map((n) => `${n.path}: uses <Timestamp> but has no video:`);
  report(bad, 'add `video: <YouTube URL>` to the frontmatter, or drop the <Timestamp>.');
});

test('<Cite> excerpts stay short (≤ 2 sentences, ≤ 160 chars) and link a source', () => {
  const bad = [];
  for (const n of notes)
    for (const m of n.body.matchAll(/<Cite\b([^>]*)>([\s\S]*?)<\/Cite>/g)) {
      const line = n.bodyStart + n.body.slice(0, m.index).split('\n').length - 1;
      const text = m[2].replace(/<[^>]+>/g, '').trim();
      const sentences = text.split(/(?<=[.!?。！？])\s*/).filter((s) => s.replace(/[“”"'…\s]/g, '').length > 1);
      if (!/\bhref="https?:\/\//.test(m[1])) bad.push(`${n.path}:${line}: <Cite> without an http(s) href`);
      if (!/\bsource="[^"]+"/.test(m[1])) bad.push(`${n.path}:${line}: <Cite> without source=`);
      if ([...text].length > 160 || sentences.length > 2)
        bad.push(`${n.path}:${line}: excerpt is ${[...text].length} chars / ${sentences.length} sentences`);
    }
  report(bad, 'quote at most a sentence or two of a copyrighted source and paraphrase the rest in your own words.');
});

test('CJK and Latin/digits are separated by a space in prose', () => {
  const bad = [];
  for (const n of notes)
    for (const { line, text } of proseLines(n))
      for (const [pair] of text.matchAll(/[㐀-鿿][A-Za-z0-9]|[A-Za-z0-9][㐀-鿿]/g)) bad.push(`${n.path}:${line}: "${pair}"`);
  report(bad, 'insert a space between Chinese and English words or numbers (e.g. `用 PyTorch 寫`), outside code and math.');
});

test('notes import only shared MDX components or demos', () => {
  const bad = [];
  for (const n of notes)
    for (const [, from] of n.body.matchAll(/^import .* from '([^']+)';?$/gm))
      if (!/components\/(mdx|demos)\/[A-Z]\w+\.astro$/.test(from) && !/\.(png|jpe?g|webp|avif|svg)$/.test(from))
        bad.push(`${n.path}: import from ${from}`);
  report(bad, 'put reusable UI in src/components/mdx (generic) or src/components/demos (course-specific); no inline HTML widgets or other imports.');
});

test('published notes have no TODO placeholders', () => {
  const bad = notes.filter((n) => !n.data.draft && /\bTODO\b/.test(n.body + (n.data.description ?? ''))).map((n) => n.path);
  report(bad, 'finish the TODOs or keep `draft: true`.');
});

test('published series notes follow the house outline', () => {
  // Order matters: summary → why it matters → body → Agent table → self-check → references.
  const outline = [
    ['<Callout type="summary" title="一句話總結">', 'a one-line summary callout at the top'],
    ['<Callout type="tip" title="為什麼 Agent Architect 要懂這些">', 'why an AI Agent Architect needs this lecture'],
    ['## 重點整理：Agent Architect 版', 'a table mapping each concept to LLM / agent practice (| 這一講的概念 | 在 LLM / Agent 工作裡的樣子 |)'],
    ['## 自我檢核', 'self-check questions as <Recall q="…"> cards'],
    ['## 參考資料與引用', 'sources: video, slides, anything cited'],
  ];
  const bad = [];
  for (const n of notes.filter((n) => n.data.series && !n.data.draft)) {
    let at = -1;
    for (const [marker, what] of outline) {
      const i = n.body.indexOf(marker);
      if (i < 0) bad.push(`${n.path}: missing \`${marker}\` (${what})`);
      else if (i < at) bad.push(`${n.path}: \`${marker}\` is out of order`);
      else at = i;
    }
    if (!/<Recall\b/.test(n.body)) bad.push(`${n.path}: no <Recall> under 自我檢核`);
  }
  report(bad, 'notes are written for an Applied AI Agent Architect; follow the outline above (see the Lecture 2 note for a full example).');
});
