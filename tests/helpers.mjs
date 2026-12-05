// Shared helpers for the repo's lint tests (node --test, no extra deps).
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';

export const root = new URL('..', import.meta.url).pathname;
export const read = (p) => readFileSync(join(root, p), 'utf8');

/** Tracked + untracked-but-not-ignored files, so a fresh file is linted before it's committed. */
export function repoFiles() {
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' });
  return out.split('\n').filter(Boolean);
}

export function walk(dir) {
  const abs = join(root, dir);
  const files = [];
  for (const name of readdirSync(abs)) {
    const p = join(abs, name);
    if (statSync(p).isDirectory()) files.push(...walk(relative(root, p)));
    else files.push(relative(root, p));
  }
  return files;
}

/** Split a note into frontmatter (parsed) and body. */
export function readNote(path) {
  const text = read(path);
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${path}: missing frontmatter`);
  const bodyStart = text.slice(0, text.indexOf(m[2])).split('\n').length;
  return { data: parseYaml(m[1]) ?? {}, body: m[2], bodyStart };
}

export const notePaths = () => walk('src/content/notes').filter((p) => /\.mdx?$/.test(p));

/**
 * Body lines that are prose: outside fenced code, display math and import lines,
 * with inline code, inline math, tags and link targets blanked out.
 */
export function proseLines({ body, bodyStart }) {
  let inCode = false;
  let inMath = false;
  const out = [];
  body.split('\n').forEach((line, i) => {
    if (/^\s*```/.test(line)) return void (inCode = !inCode);
    if (/^\s*\$\$/.test(line)) return void (inMath = !inMath);
    if (inCode || inMath || /^import /.test(line)) return;
    const text = line
      .replace(/`[^`]*`/g, ' ')
      .replace(/\$[^$]*\$/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\]\([^)]*\)/g, '] ');
    out.push({ line: bodyStart + i, text });
  });
  return out;
}

/** WCAG relative-luminance contrast ratio between two #rrggbb colours. */
export function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Fail with every violation listed, each with a file:line and a fix hint. */
export function report(violations, hint) {
  if (violations.length) throw new Error(`${violations.length} violation(s):\n  ${violations.join('\n  ')}\n\nFix: ${hint}`);
}
