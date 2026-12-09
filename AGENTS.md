# Instructions for coding agents

## Project context
- This is a Persian, right-to-left, multi-page website built with plain HTML, CSS, browser JavaScript, and a small Node.js HTTP server. Keep the existing stack; do not add a framework or dependency without a clear, approved need.
- Read `README.md`, `PROJECT_STATUS.md`, and the relevant documents under `docs/` before changing behavior. Treat the current implementation as the source of truth for what is actually live.
- Work on `development` unless the user explicitly directs otherwise. Check the current branch, remote state, and working tree first. Do not commit, push, merge, or deploy unless explicitly requested.

## Product, privacy, and safety boundaries
- The product definition is a draft, not authorization to implement every listed capability. Proposed roles, workflows, and design concepts remain unconfirmed until the project owner approves them.
- Booking, authentication, staff panels, user accounts, live inventory/orders/payments, and course registration are not active. Keep previews clearly non-operational; do not add real collection, transmission, or storage of personal data without an approved design and security review.
- Do not enable Supabase or run `supabase/schema.sql`. It is historical reference only; the site has no active database connection.
- Never invent medical guidance, professional credentials, publications, business facts, addresses, prices, stock, course details, or customer outcomes. Preserve attribution and uncertainty in the research audits; a missing search result is not proof that a credential does not exist.
- The assistant sends user messages to OpenAI. Do not invite sensitive health or identity information, and keep `OPENAI_API_KEY` server-side. Never write secrets to source, tests, logs, or committed environment files.
- Do not include `backups/`, generated `public/optimized/`, or the ignored `docs/traditional-medicine-research-plan.md` in commits or handoff artifacts.

## Implementation and verification
- Preserve Persian copy, RTL behavior, mobile-first layout, existing design tokens, accessibility, and reduced-motion support. Prefer small, scoped changes.
- Static files are served through the explicit allowlist in `server.js`. If a public file is intentionally added, update and test the allowlist as appropriate; do not broaden file serving to arbitrary paths.
- Use Node.js `22.14.0`. Run `npm test`, `npm run build:assets`, and the repository's JavaScript syntax check when relevant. Build checks use `docker build --tag mehryar-website:ci .`; this does not publish or deploy the image.
- There is no `package-lock.json`, so `npm install --include=dev --no-audit --no-fund` is not a fully locked install. Do not claim reproducibility that has not been established.
- Review the final diff and staged paths before any requested commit or push. Keep changes confined to `development`; do not change `main` unless explicitly asked.
- For authorized implementation tasks in the GitHub-first workflow, use one task-scoped commit on `development`, push it normally to `origin/development`, and verify GitHub Actions for that SHA. Follow task-specific restrictions on commits or pushes and stop for an unresolved owner decision.
