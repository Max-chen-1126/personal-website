# Operations (Cloudflare dashboard state)

Human runbook for settings that live in Cloudflare, not in this repo. Config that is in the repo (`wrangler.jsonc`, `public/_headers`) documents itself.

- **Workers Builds** is connected to GitHub. Build: `npm run build`. Deploy: `npx wrangler deploy`. Non-main branches: `npx wrangler preview`. The project name must be `weilingchen-fyi` (same as `wrangler.jsonc`).
- **www → apex**: DNS `www` A `192.0.2.0` (Proxied) + Redirect Rule "Redirect from WWW to root", 301, keeps the query string. Static-asset `_redirects` can't match on host.
- **Email Routing**: `hi@weilingchen.fyi` forwards to the personal inbox; catch-all off.
- **Web Analytics** on (no cookies). Domain auto-renews 2027-11-05.
- **Push didn't deploy**: Worker → Settings → Builds. If it says "disconnected from your Git account", open Manage, check the "Cloudflare Workers and Pages" GitHub App can see the repo, Disconnect/Connect, push again.
- **Performance**: trust PageSpeed Insights; local headless Lighthouse counts a phantom 153 KB script.
- **Preview URLs** (`*-weilingchen-fyi.<account>.workers.dev`) work since PR #1. They sit behind a Cloudflare Access app "Cloudflare Workers Preview URLs" (Worker → Settings → Worker Access: *Previews only*, allow Cloudflare account members). Production stays public.
