# Codex handoff: MehrYar website

## Repository and current baseline
- Repository: `brainyhamid-boop/mehryar-website`.
- Development branch: `development`; stable target: `main`. At the start of this handoff review, the checkout was clean and synchronized at `e9c7450` with `origin/development`. Re-check the current branch and status; this handoff adds a follow-up commit.
- `origin/main` was at `9166433` when checked. Do not infer current remote state from these snapshot hashes.
- The latest check inspected before this handoff passed for the baseline commit: `Tests, JavaScript syntax, and asset build`. The handoff change adds a Docker image build check to CI; verify the new run after push.
- The existing open PR #1 is from a legacy UI branch to `main` and was reported as conflicting; it is not a PR for current `development`. Do not alter or merge it as part of this handoff.

## Stack and entry points
- Plain multi-page HTML, CSS, and browser JavaScript; Node.js HTTP server in `server.js`. Do not migrate to React, Tailwind, or another framework for routine UI work.
- `index.html`, `home.js`, `home.css`: home page; `luxe.css` and `luxe.js`: shared design system and chrome.
- Section pages are under `appointments/`, `announcements/`, `knowledge/`, `academy/`, `shop/`, and `about/`; `detail/` renders content detail routes.
- `server.js` has an explicit static-file allowlist, security headers, assistant API, request limits, and route handling. Preserve the allowlist model.
- `content-data.js` and `announcements-data.js` contain publishable content. Empty states are intentional until content is approved.
- `optimize-assets.js` writes generated WebP files under ignored `public/optimized/`.

## What is operational
- Static pages and the small Node server are operational.
- `/api/assistant` calls the OpenAI Responses API using server-side `OPENAI_API_KEY`. The key is optional for server startup; without it the API returns a configuration error. User messages are transmitted to OpenAI, so do not solicit sensitive health or identity data.
- Online booking, sign-in, user accounts, protected admin/secretary panels, real orders, payment, course enrollment, and active database storage are not implemented. Calendars, panels, market listings, product cards, cart, address, and checkout are previews only; do not make them operational without owner approval and an appropriate security/privacy design.
- Supabase is not part of runtime. `supabase/schema.sql` is legacy reference and must not be run or treated as the selected architecture.
- `docs/01-product-definition.md` is explicitly a draft. `docs/website-section-plan.md` identifies user needs and panel concepts as hypotheses. Preserve that distinction from approved business decisions.
- Research audits do not establish that credentials are absent. Do not conflate same-name academic records with the practitioner or turn a missing search result into a negative finding.

## Setup and checks
Use Node.js `22.14.0`:

```sh
npm install --include=dev --no-audit --no-fund
npm test
npm run build:assets
find . -type f -name '*.js' -not -path './node_modules/*' -not -path './.git/*' -print0 | xargs -0 -r -n1 node --check
docker build --tag mehryar-website:local .
```

`package-lock.json` is absent, so npm installation is not fully lockfile-reproducible. GitHub Actions runs tests, JavaScript syntax checks, asset generation, and a Docker build (without push/deployment). Review the Actions result for the current commit; the prior baseline's green status does not validate subsequent changes.

## Security and repository hygiene
- Keep `OPENAI_API_KEY` and all credentials out of browser code, logs, source control, and handoff text. `.gitignore` and `.dockerignore` exclude `.env` files; do not remove those exclusions.
- `backups/` and `docs/traditional-medicine-research-plan.md` are ignored local material; do not stage, copy into public docs, or upload them. `backups/` contains obsolete historical implementation and configuration.
- `docs/`, `supabase/`, `backups/`, dotfiles, and unapproved paths must not become publicly servable. Do not weaken server allowlists or Docker ignore rules casually.
- `PUBLIC_ORIGIN`/`ALLOWED_ORIGINS` configure assistant origins. `TRUST_PROXY_ORIGIN=true` and `TRUST_PROXY=true` are safe only behind a trusted proxy that overwrites the relevant forwarded headers.
- The current workflow builds, but does not publish or deploy the image. Hosting configuration and active deployment were not verified; canonical URLs alone do not establish deployment status.

## Recommended first prompt for Codex

> Read `AGENTS.md`, `README.md`, `PROJECT_STATUS.md`, and the relevant documents in `docs/`. Before editing, inspect the current branch, working tree, remote state, and CI checks; preserve all existing local and ignored files. Summarize the current implementation and distinguish operational behavior from draft product requirements. Do not change `main`, create or merge a PR, deploy, activate Supabase, implement booking/authentication/payments, or publish unverified medical/business claims unless I explicitly ask. For the specific task I give you, make the smallest change in the existing HTML/CSS/JavaScript/Node stack, add or update focused tests, run the documented checks, and report any check that could not be run. Do not commit or push unless I explicitly request it.
