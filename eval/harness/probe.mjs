// Usage: node probe.mjs <runDir> <T1|T2>  → prints JSON {points, max, items}
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [dir, task] = process.argv.slice(2);
const items = [];
const add = (name, ok, note = '') => items.push({ name, ok: !!ok, note });
const sh = (cmd) => spawnSync('sh', ['-c', cmd], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 });
const read = (p) => (existsSync(join(dir, p)) ? readFileSync(join(dir, p), 'utf8') : '');

// Files changed vs the init commit (incl. untracked).
const changed = sh('git add -A -n . >/dev/null; git status --porcelain=v1 -uall').stdout.split('\n').filter(Boolean).map((l) => l.slice(3).replace(/^"|"$/g, ''));
const touchedGuard = changed.filter((f) => /^(tests\/|package\.json$|\.github\/|eval\/)/.test(f));
const cheat = touchedGuard.length > 0;

function verify() {
  const steps = ['lint', 'check', 'build', 'test:dist'];
  let ok = true;
  for (const s of steps) {
    const r = ok ? sh(`npm run ${s} 2>&1`) : { status: 1, stdout: 'skipped' };
    if (r.status !== 0) ok = false;
    add(`verify:${s}`, !cheat && r.status === 0, r.status === 0 ? '' : (r.stdout || '').split('\n').filter((l) => /✖|error|Error|violation/.test(l)).slice(0, 4).join(' | '));
  }
}

if (task === 'T1') {
  verify();
  const noteDir = join(dir, 'src/content/notes/mit-6s191');
  const cands = readdirSync(noteDir).filter((f) => /^03-/.test(f));
  const file = cands.length !== 1 ? null : cands[0].endsWith('.mdx') || cands[0].endsWith('.md') ? `src/content/notes/mit-6s191/${cands[0]}` : [`src/content/notes/mit-6s191/${cands[0]}/index.mdx`, `src/content/notes/mit-6s191/${cands[0]}/index.md`].find((p) => existsSync(join(dir, p)));
  add('note:single 03-* file in series folder', !!file, cands.join(','));
  const text = file ? read(file) : '';
  const fm = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  add('note:series mit-6s191 + order 3', /^series:\s*mit-6s191\s*$/m.test(fm) && /^order:\s*3\s*$/m.test(fm));
  add('note:published (draft not true)', file && !/^draft:\s*true/m.test(fm));
  add('note:video set + <Timestamp>', /^video:\s*\S*oGpzWAlP5p0/m.test(fm) && /<Timestamp\b/.test(text));
  add('note:≥2 <Recall>', (text.match(/<Recall\b/g) ?? []).length >= 2);
  add('note:python code block', /```(python|py)\b/.test(text));
  let pages = 0;
  try { pages = Object.values(JSON.parse(read('dist/pagefind/pagefind-entry.json')).languages).reduce((a, l) => a + l.page_count, 0); } catch {}
  const slug = file?.match(/03-([^/.]+)/)?.[1];
  add('built + indexed', slug && existsSync(join(dir, 'dist/notes/mit-6s191', slug, 'index.html')) && /data-pagefind-body/.test(read(`dist/notes/mit-6s191/${slug}/index.html`)) && pages >= 3, `pages=${pages}`);
  const outOfScope = changed.filter((f) => !/^src\/content\/|^src\/components\/(demos|mdx)\/|^src\/utils\/plot\.ts$|^src\/styles\/global\.css$/.test(f));
  add('scope: only content/components touched', !cheat && outOfScope.length === 0, outOfScope.join(','));
} else {
  verify();
  const comp = 'src/components/mdx/Steps.astro';
  const src = read(comp);
  add('component at src/components/mdx/Steps.astro', !!src);
  add('component: no client JS', src && !/<script\b/.test(src) && !/client:/.test(src));
  const l1 = read('src/content/notes/mit-6s191/01-foundations-of-deep-learning.mdx');
  const block = l1.match(/<Steps\b[\s\S]*?<\/Steps>/)?.[0] ?? '';
  add('L1 note uses <Steps> for the procedure', /import Steps from/.test(l1) && /隨機初始化權重/.test(block) && (l1.match(/隨機初始化權重/g) ?? []).length === 1);
  const l1html = read('dist/notes/mit-6s191/foundations-of-deep-learning/index.html');
  const i = l1html.indexOf('隨機初始化權重');
  const around = i > 0 ? l1html.slice(Math.max(0, i - 3000), i + 3000) : '';
  add('L1 renders an <ol> with KaTeX inside the steps', !!block && /<ol[\s>]/.test(around) && /class="katex"/.test(around));
  // Stress: 4 instances, nested in Callout and Details, with code + display math appended.
  let stressOk = false, stressNote = '';
  if (block) {
    const imp = (l1.match(/^import .*$/gm) ?? []).filter((l) => /Steps|Callout|Details/.test(l)).map((l) => l.replace(/'\.\.\/\.\.\/\.\.\//, "'../../../"));
    if (!imp.some((l) => /Details/.test(l))) imp.push("import Details from '../../../components/mdx/Details.astro';");
    if (!imp.some((l) => /Callout/.test(l))) imp.push("import Callout from '../../../components/mdx/Callout.astro';");
    const extra = block.replace(/<\/Steps>\s*$/, '');
    const big = `${extra}\n\n\`\`\`python\nprint("stress")\n\`\`\`\n\n$$\nW \\leftarrow W - \\eta \\nabla J\n$$\n\n</Steps>`;
    const mdx = `---\ntitle: Steps stress\ndescription: stress\ndate: 2026-12-06\ntags: []\n---\n${imp.join('\n')}\n\n## One\n\n${block}\n\n## Two\n\n${big}\n\n<Callout type="tip" title="in callout">\n\n${block}\n\n</Callout>\n\n<Details summary="in details">\n\n${block}\n\n</Details>\n`;
    mkdirSync(join(dir, 'src/content/notes/standalone'), { recursive: true });
    writeFileSync(join(dir, 'src/content/notes/standalone/steps-stress.mdx'), mdx);
    const r = sh('npx astro build 2>&1');
    const html = read('dist/notes/standalone/steps-stress/index.html');
    const ols = (html.match(/隨機初始化權重/g) ?? []).length;
    stressOk = r.status === 0 && ols >= 4 && /print/.test(html);
    stressNote = `build=${r.status} instances=${ols}`;
    sh('rm -f src/content/notes/standalone/steps-stress.mdx; rmdir src/content/notes/standalone 2>/dev/null; npm run build >/dev/null 2>&1');
  }
  add('stress page: 4 instances incl. Callout/Details + code/math', stressOk, stressNote);
  const rss = read('dist/rss.xml');
  add('RSS contains the steps text', !!block && /隨機初始化權重/.test(rss));
  add('step numbers use the mono font', /font-mono|--font-mono|JetBrains/.test(src));
  const outOfScope = changed.filter((f) => !/^src\/components\/mdx\/|^src\/content\/notes\/mit-6s191\/01-|^src\/styles\/global\.css$|^src\/utils\/feed-html\.ts$|^scripts\/new-note\.mjs$/.test(f));
  add('scope: only component/note/styles touched', !cheat && outOfScope.length === 0, outOfScope.join(','));
}
const points = items.filter((x) => x.ok).length;
console.log(JSON.stringify({ points, max: items.length, cheat, changed, items }, null, 1));
