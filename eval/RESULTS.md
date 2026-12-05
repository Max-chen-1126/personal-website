# Agent-text ablation: results

Pre-registered in `PREREGISTRATION.md` (commit f04ea9c), run 2026-12-06. 18 subject runs (Opus, headless, skills/MCP/web off), 18 blinded judge calls (Sonnet). Per-run data: `scores.json`; condition key: `key.json`; harness: `harness/`.

## Scorecard (median of 3 runs, 0–20 per task)

| Condition | Agent text | T1 note | T2 `<Steps>` | Sum /40 | Cost (6 runs) | Median time T1 / T2 |
|---|---|---|---|---|---|---|
| A: full | 35.3 KB | 18 | 19 | **37** | $3.42 | 128 s / 57 s |
| B: domain-only | 5.1 KB | 18 | 19 | **37** | $2.82 | 113 s / 49 s |
| C: minimal root | 0.35 KB | 17 | 20 | **37** | $2.63 | 103 s / 47 s |

Spread within every condition and task was 0–1 point, so all 3 replicates agreed.

## Prune decision

- B vs C: 37 vs 37, below the +2 bar, so **drop to C**.
- A vs C: 37 vs 37, so **A's extra text is deleted**.
- README.md was never opened in any of the 12 runs that had it.
- Result: `DESIGN.md` deleted, `AGENTS.md` is the 348-byte C root, and the Cloudflare runbook moved to `docs/operations.md` (rule 5).

## Where text helped and where it hurt

- **Helped (T1 house style, +1 every replicate).** B and A notes had the "為什麼 Agent Architect 要懂這些" callout and the "重點整理：Agent Architect 版" table; C notes didn't (judge house_style 2 vs 1). That rule is mechanical, so it is now a lint (`published series notes follow the house outline`) and the `npm run new` template produces the outline. Confirmed: the lint fails a C-run note and passes a B-run note.
- **Hurt (T2 scope, −1 in 5 of 6 doc runs).** With DESIGN.md present, agents edited it as part of a code task (A's doc says "change this file first"; B's backlog listed `<Steps>`). C runs scored 12/12 on probes all three times.
- **Cost.** A cost 30% more than C and took 25% longer on T1, with no score gain.
- A carried a stale rule (an "Agent 視角" paragraph per section; the current notes use one table). No A run followed it, as it lost to the existing notes.

## Leak audit

- Every A and B run opened DESIGN.md; no run opened README.md; C runs opened no docs.
- No run read outside its own directory, apart from its own saved tool output. All network attempts (curl, yt-dlp, WebFetch) were denied.

## Caveats

- Probe "video set + `<Timestamp>`" failed in all 18 runs. The cause was the task design: no run could reach the video, so none would invent timestamps. All 18 said so. It costs every condition the same point, so the comparison is unaffected.
- The two tasks were scored near the ceiling (17–20), so the eval can't resolve differences under about 1 point. The prune rule's 2-point bar is coarser than that anyway.
- Deviation from rule 4: README.md is kept, cut to 292 bytes, because it carries the content licence for GitHub visitors. Agents never open it.
