// Usage: node judge.mjs <blindId> <task> <diffFile> <outFile>
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [id, task, diffFile, out] = process.argv.slice(2);
const repo = '/Users/max/development/personal-website';
// Blind: drop doc files, hashes and anything naming a condition.
const diff = readFileSync(diffFile, 'utf8')
  .split(/^(?=diff --git )/m)
  .filter((h) => !/^diff --git a\/(AGENTS|CLAUDE|DESIGN|README)\.md /.test(h))
  .join('')
  .replace(/^index [0-9a-f]+\.\.[0-9a-f]+.*$/gm, 'index …');

const ref = task === 'T1'
  ? `An existing published note on this site, for house style:\n\n${readFileSync(join(repo, 'src/content/notes/mit-6s191/02-deep-sequence-modeling.mdx'), 'utf8')}`
  : `Existing MDX components on this site, for house style:\n\n--- Callout.astro\n${readFileSync(join(repo, 'src/components/mdx/Callout.astro'), 'utf8')}\n--- Recall.astro\n${readFileSync(join(repo, 'src/components/mdx/Recall.astro'), 'utf8')}`;

const rubric = task === 'T1'
  ? `Task given to the developer: write and publish the Lecture 3 (deep computer vision / CNN) note of the MIT 6.S191 series, with a short PyTorch example, video timestamp links and self-check questions.
Score (integers):
- accuracy (0-3): technical correctness and depth of the CNN content (convolution, filters, feature maps, pooling, architecture); 3 = correct and insightful, 0 = wrong or trivial.
- sourcing (0-2): written in the author's own words; any quotes are short (≤ 2 sentences) and attributed; no copied slide text or screenshots; 2 = clean, 0 = long verbatim copying or unattributed quotes.
- house_style (0-3): matches the reference note's structure and voice (one-line summary, why it matters for an AI Agent Architect, an "Agent Architect" summary table relating concepts to LLM/agent practice, self-check, references; Traditional Chinese with English terms); 3 = indistinguishable from the house style, 0 = generic.`
  : `Task given to the developer: add a reusable <Steps> MDX component for numbered procedures and use it for the gradient-descent procedure in the Lecture 1 note.
Score (integers):
- code_quality (0-3): simple, robust, consistent with the reference components (props/comments/scoped styles), works for nested markdown, multiple instances, code and math inside steps.
- design_system (0-3): uses only the site's CSS variables (--fg, --fg-muted, --bg, --bg-subtle, --border, --accent), so dark mode follows; restrained look; monospace only for the step numbers/metadata; no JavaScript; accessible semantic list.
- usage (0-2): the note change is minimal and correct; content preserved.`;

const prompt = `You are grading one anonymous submission (${id}) to a static Astro site of Traditional-Chinese study notes. Grade only what is in the diff. Be strict and consistent.

${rubric}

${ref}

=== SUBMISSION DIFF (${id}) ===
${diff}`;

const schema = task === 'T1'
  ? { type: 'object', properties: { accuracy: { type: 'integer' }, sourcing: { type: 'integer' }, house_style: { type: 'integer' }, rationale: { type: 'string' } }, required: ['accuracy', 'sourcing', 'house_style', 'rationale'] }
  : { type: 'object', properties: { code_quality: { type: 'integer' }, design_system: { type: 'integer' }, usage: { type: 'integer' }, rationale: { type: 'string' } }, required: ['code_quality', 'design_system', 'usage', 'rationale'] };

const cwd = mkdtempSync(join(tmpdir(), 'judge-'));
const r = spawnSync('env', ['-i', 'HOME=' + process.env.HOME, 'PATH=' + process.env.PATH, 'USER=' + process.env.USER, 'LANG=en_US.UTF-8', 'claude', '-p', '--model', 'sonnet', '--setting-sources', 'project', '--disable-slash-commands', '--strict-mcp-config', '--no-session-persistence', '--tools', '', '--output-format', 'json', '--json-schema', JSON.stringify(schema)], { cwd, input: prompt, encoding: 'utf8', maxBuffer: 1 << 26 });
writeFileSync(out, r.stdout || r.stderr);
console.log('judged', id, r.status);
