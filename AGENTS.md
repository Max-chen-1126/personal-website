# AGENTS.md

weilingchen.fyi: a static Astro site of Traditional-Chinese study notes (MDX in `src/content/`).

- `npm run verify` must pass before you finish (lint → type check → build → built-site tests). Each failure prints its fix.
- Start a note with `npm run new -- --series <id|0> --title "<title>" --yes`, then edit the file it creates. `0` means a standalone note; `--series` is required with `--yes`.
