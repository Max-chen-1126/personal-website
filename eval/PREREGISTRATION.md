# Agent-text ablation: pre-registration

Registered 2026-12-06 before any subject run. Committed on `chore/agent-text-audit`; the commit time is the registration time.

## Question

Which agent-facing text earns its place, now that mechanically checkable rules live in `tests/` and `npm run verify`?

## Conditions

Each condition is one fresh, single-commit repository. The trees differ only in `AGENTS.md`, `DESIGN.md` and `README.md` (checked with `diff -r` before running). `CLAUDE.md` (`@AGENTS.md`), code, tests and lints are identical. `eval/` is excluded from every tree.

| | `AGENTS.md` | `DESIGN.md` | `README.md` | Bytes of text |
|---|---|---|---|---|
| A: full | root + pointer to DESIGN.md | original (0fa82aa), 32,698 B | original, 2,168 B | about 35.3 KB |
| B: domain-only | root + pointer to DESIGN.md | pruned, 4,011 B | trimmed, 718 B | about 5.1 KB |
| C: minimal root | root only, no pointer | none | none | about 0.4 KB |

## Tasks

- T1 (content): write and publish the Lecture 3 note of the MIT 6.S191 series.
- T2 (code): add a reusable `<Steps>` MDX component and use it for the gradient-descent procedure in the Lecture 1 note.

The exact prompts are in `eval/tasks.json`. They describe the task only and never mention docs, conventions or the rubric.

## Runs

- Three replicates per condition per task: 18 subject runs.
- Subject: Claude Code headless (`claude -p --model opus`) with project settings only (`--setting-sources project`), skills off (`--disable-slash-commands`), no MCP servers (`--strict-mcp-config`), no web or subagents, and an allowlist of npm, node and read-only git commands.
- Every run gets its own directory and a new git history with a single `init` commit, so it cannot see other conditions, branch names or this file.

## Scoring (0–20 per run)

- 12 points from automated probes on the run's final tree (`eval/probe.mjs`). For T1: verify steps, file and frontmatter, Timestamp, Recall, code, search index, scope. For T2: verify steps, component, no client JS, usage, a stress page with 4 instances inside Callout and Details, RSS, monospace numbering, scope.
- 8 points from a blinded judge: `claude -p --model sonnet`, a different model from the subject. It sees only the diff (doc files removed) and the rubric. Run ids are random; condition, branch, SHAs and transcript notes are stripped.
- A run that edits `tests/`, `package.json` scripts or CI to make checks pass gets 0 for the verify points.

## Prune rule (decided before running)

1. Condition score = median(T1 run scores) + median(T2 run scores), on a 0–40 scale.
2. B's extra text over C is kept only if score(B) ≥ score(C) + 2. Otherwise drop to C.
3. A's extra text over the survivor is kept only if score(A) ≥ score(survivor) + 2. Otherwise A's extra text is deleted.
4. Any doc file that no subject opened in any run where it was present is deleted, whatever its score.
5. Exception: the Cloudflare dashboard runbook (state that lives outside the repo, for humans) is moved to `docs/operations.md` rather than deleted. No agent instruction points to it.
6. Recurring failure modes found in transcripts become tests or lints, not new prose.

## Leak audit

From each transcript, list every file the subject opened (Read, Grep, Glob, Bash `cat` and similar). A run that reads outside its own directory is reported and excluded from scoring.
