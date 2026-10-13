# Vouch

**Peer-to-peer resume reviews. Get your resume reviewed, or get paid to review.**

Vouch replaces cold LinkedIn DMs with a direct, verified path to honest feedback. One account, two modes:

| | Applicants (students) | Reviewers (students and alumni with a verified work email) |
| --- | --- | --- |
| What they do | Upload a resume, pick a company or role focus, pay once | Claim matching tickets, pin comments, dictate feedback |
| Price / pay | $15 flat, back in 48h or refunded | $12 per review ($20 when picked directly, +$10 Express): $48 to $80 an hour at about 15 min per review |
| Privacy | Resume redacted in the browser; the original never uploads | Identity hidden behind an alias; work email stored only as a hash |
| Upside | A better shot at a referral than a cold DM | Paid via Stripe; Vacation Mode anytime |

When a reviewer flags a high-potential candidate, the applicant can accept a connection: both names unlock and a direct chat opens. Referrals are optional and never bought or sold.

Product and design decisions: [`docs/DESIGN.md`](docs/DESIGN.md). Setup and deployment guide: [`docs/SETUP.md`](docs/SETUP.md).

## Features

- **Sign-up and verification:** any email signs up. A `.edu` code adds the Verified Student badge. A work email at a listed company unlocks Reviewer Mode.
- **Redaction Studio:** names, emails, phones, links and addresses are detected and blacked out in the browser. Pages are rasterized so no text leaks. The server rejects anything that still contains text or metadata.
- **Feedback modes:** General (anyone verified at the company) or Specialized (weighted role mix, matched by a score in Postgres).
- **Add-ons:** Direct Alum Selection ($25), Priority Express (24h, +$10), Cover Letter or Cold DM Audit (+$10), V2 Re-Review (+$5).
- **Review canvas:** PDF pins plus mandatory voice dictation (Web Speech API). Paste is blocked, typed edits are capped at 30%, and pace and timing are checked on the server.
- **Payments:** Stripe Checkout, escrowed Stripe Connect payouts, automatic refunds. Idempotent everywhere.
- **Deadline job:** reassigns a claim once, refunds missed deadlines, retries failed refunds and payouts.
- **Connections:** opt-in unmasking and realtime chat.
- **Design:** Apple-style system typography, light and dark mode, spring motion, reduced-motion support, responsive down to 375px.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · `motion` · Supabase (Postgres + RLS, Auth, Realtime, Storage) · Stripe (Checkout + Connect) · PDF.js + pdf-lib · Vitest · Playwright

## Run it locally

**Prerequisites:** Node 24, Docker Desktop (running), and the Stripe CLI (`brew install stripe/stripe-cli/stripe` or the binary from github.com/stripe/stripe-cli/releases).

```bash
npm install
```
```bash
npm run setup
```
```bash
npm run dev:all:stripe
```

`npm run setup` starts local Supabase, writes every key into `.env.local`, generates local secrets, connects Stripe test mode, and loads demo data. It stops only twice: click "Allow" for the Stripe CLI, and paste your Stripe test secret key. Then open http://localhost:3000.

No Stripe account yet? Run `npm run dev:all` instead. A built-in test checkout replaces Stripe (local only; never in production).

| Local service | URL |
| --- | --- |
| App | http://localhost:3000 |
| Email inbox (Mailpit) | http://127.0.0.1:54324 |
| Supabase Studio | http://127.0.0.1:54323 |

**Demo accounts:** `npm run seed:demo` creates `applicant@demo.test` (Verified Student), `reviewer.acme@demo.test` and `reviewer.globex@demo.test`, and prints the shared local password.

**Test payments:** card `4242 4242 4242 4242`, any future date, any CVC, any ZIP.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | One-shot local setup (add `-- --reset-db` to wipe and reload the database) |
| `npm run dev:all:stripe` | App + deadline worker + Stripe webhook forwarding |
| `npm run dev:all` | App + deadline worker (fake checkout) |
| `npm run db:reset` | Re-apply migrations and seed, regenerate DB types |
| `npm run seed:demo` | Create the demo accounts (idempotent) |
| `npm run db:link` / `npm run db:push` | Link a Supabase cloud project / push migrations and seed to it |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm test` | Unit + integration tests (needs local Supabase) |
| `npm run test:e2e` | Browser tests on port 3100 with the test checkout |

Real Stripe browser test: run `scripts/stripe-listen.sh 3100 &`, then `E2E_PAYMENTS=stripe npm run test:e2e -- stripe-checkout`.

## Project structure

```
src/app/            Pages and route handlers (applicant/, reviewer/, connections/, auth/, api/)
src/components/     UI; ui/ holds the design-system primitives, landing/ the landing animation
src/lib/            Pure, unit-tested logic (pricing, SLA, match score, redaction, dictation)
src/server/         Server-only logic (tickets, matching, reviews, payouts, payments, SLA worker)
supabase/           Migrations, seed data, local config
scripts/            setup, demo seed, deadline worker, Stripe listener, dev helpers
tests/              unit/, integration/ (real local DB), e2e/ (Playwright)
docs/               DESIGN.md (decisions), SETUP.md (local + deployment guide)
.github/workflows/  Production deadline job (every 5 minutes)
```

## Publishing

Full walkthrough: [`docs/SETUP.md`](docs/SETUP.md), Part B. In short:

1. Create a Supabase cloud project, then `npm run db:link -- --project-ref <ref>` and `npm run db:push`.
2. Set up Resend with your domain and use it as SMTP for both Supabase Auth and the app.
3. Add two Stripe webhook endpoints (`checkout.session.completed`, and Connect `account.updated`) at `https://<your-domain>/api/stripe/webhook`.
4. Import the repo into Vercel, add the production environment variables, deploy, attach your domain.
5. Add `APP_URL` and `CRON_SECRET` as GitHub Actions secrets so the deadline job runs.

**Before real users:** a domain for email, Terms of Service and Privacy Policy pages, Stripe live activation (Connect with Accounts v1 support enabled), and removal of the `acme.test` / `globex.test` test companies.

## Privacy guarantees

- **Redaction:** detection, blackout and rasterization happen in the browser. The original PDF is never uploaded.
- **Hashing:** work and student emails are never stored, only `sha256(HASH_PEPPER + email)` and the domain.
- **Zero audio:** only the text transcript is stored. Note that Chrome's speech recognition sends audio to the browser vendor's speech service.
- **Row-level security** on every table; the service-role key is used only in server-only modules.

## Known limitations

- Dictation checks are friction, not proof: a determined user could forge transcript data.
- Rasterized redaction makes PDFs larger and not text-selectable.
- Inbound-email verification ("I'll send an email") needs an inbound email provider and adapter before production. The "Email me a code" method works everywhere.
- Payouts use Stripe Accounts v1. Migrating to Accounts v2 is a future task.
- No same-school reviewer matching, admin console or reviewer ratings yet.
