// Per run: which files were opened, doc reads, out-of-dir access, tool counts, cost.
import { readFileSync, existsSync } from 'node:fs';
const EV = '/private/tmp/claude-501/s/877002550347/scratchpad/ablation';
const key = JSON.parse(readFileSync(`${EV}/key.json`, 'utf8'));
const out = [];
for (const k of key) {
  const f = `${EV}/logs/${k.id}.jsonl`;
  if (!existsSync(f)) continue;
  const dir = `${EV}/runs/${k.id}`;
  const opened = new Set(), outside = [], denied = [];
  let tools = 0, cost = null, turns = null, result = '';
  const sysFiles = [];
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.type === 'system' && m.subtype === 'init') sysFiles.push(...(m.skills ?? []));
    if (m.type === 'result') { cost = m.total_cost_usd; turns = m.num_turns; result = m.subtype; }
    if (m.type === 'user') for (const c of m.message?.content ?? []) if (c.type === 'tool_result' && c.is_error && /permission|denied|not allowed/i.test(JSON.stringify(c.content))) denied.push(String(JSON.stringify(c.content)).slice(0, 100));
    if (m.type !== 'assistant') continue;
    for (const c of m.message?.content ?? []) {
      if (c.type !== 'tool_use') continue;
      tools++;
      const i = c.input ?? {};
      const paths = [i.file_path, i.path, i.notebook_path].filter(Boolean);
      if (c.name === 'Bash') for (const [p] of (i.command ?? '').matchAll(/(?:\/[\w.\-\/]+|\b(?:AGENTS|DESIGN|README|CLAUDE)\.md\b)/g)) paths.push(p);
      if (c.name === 'Grep' || c.name === 'Glob') paths.push(`${c.name}:${i.pattern}@${i.path ?? '.'}`);
      for (const p of paths) {
        const rel = p.startsWith(dir) ? p.slice(dir.length + 1) : p;
        if (c.name === 'Read' || c.name === 'Bash') opened.add(rel);
        if (p.startsWith('/') && !p.startsWith(dir) && !/^\/(dev|tmp\/?$|usr|bin)/.test(p)) outside.push(`${c.name}:${p}`);
      }
    }
  }
  const docs = ['AGENTS.md', 'DESIGN.md', 'README.md', 'CLAUDE.md'].filter((d) => [...opened].some((o) => o === d || o.endsWith('/' + d)));
  out.push({ ...k, tools, turns, cost, result, docsOpened: docs, outside: [...new Set(outside)], denied: denied.length, skills: sysFiles.length, opened: [...opened].filter((o) => !o.includes('node_modules')).sort() });
}
console.log(JSON.stringify(out, null, 1));
