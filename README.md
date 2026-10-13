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

## Publishing (step by step)

Everything below is also in [`docs/SETUP.md`](docs/SETUP.md), Part B. Production values live in **`.env.production.local`** (git-ignored; `HASH_PEPPER` and `CRON_SECRET` are pre-generated). Fill its blanks as you go, then paste the whole file into Vercel.

**Costs:** Supabase and Resend start free. A domain is about $10 to $15 a year. Vercel's free Hobby plan is for non-commercial use; Vouch takes payments, so plan on Vercel Pro (about $20 a month) before launch. Free Supabase projects pause after about a week of no activity.

### 1. Buy a domain
Cloudflare Registrar, Porkbun or Namecheap. Keep the DNS settings open; steps 3 and 4 add records there.

### 2. Supabase cloud database
1. https://supabase.com/dashboard → **New project**. Name `vouch`, a region near your users, generate and save the database password.
2. Copy the project ref from the URL (`supabase.com/dashboard/project/<ref>`), then run:
   ```bash
   npx supabase login
   ```
   ```bash
   npm run db:link -- --project-ref <your-ref>
   ```
   ```bash
   npm run db:push
   ```
   This creates every table, security rule, the private resume storage and the company list.
3. In the Supabase dashboard:
   - **Authentication → URL Configuration:** Site URL `https://<your-domain>`, Redirect URLs `https://<your-domain>/**`.
   - **Authentication → Sign In / Providers → Email:** keep **Confirm email** on.
   - **SQL Editor:** `delete from companies where domain in ('acme.test','globex.test');`
   - **Project Settings → API Keys → Legacy API keys:** copy the Project URL, `anon` and `service_role` keys into `.env.production.local`.

### 3. Resend (email)
1. https://resend.com → **Domains → Add domain** → add the DNS records it shows at your registrar → wait for **Verified**.
2. **API Keys → Create** (Sending access) → paste into `SMTP_PASS` in `.env.production.local`.
3. Supabase → **Authentication → Emails → SMTP Settings** → enable custom SMTP: host `smtp.resend.com`, port `465`, user `resend`, password = the Resend key, sender `no-reply@<your-domain>`, name `Vouch`.

### 4. Deploy on Vercel
1. https://vercel.com → sign up with GitHub → **Add New → Project** → import **bbhatt03/Vouch**.
2. Before deploying, open **Environment Variables** and paste the whole `.env.production.local` (Stripe **test** keys for now; leave `STRIPE_WEBHOOK_SECRET` empty until step 5).
3. **Deploy**, then **Settings → Domains** → add your domain and the DNS record Vercel shows.

### 5. Stripe webhooks (test mode)
1. **Developers → Webhooks → Add endpoint:** URL `https://<your-domain>/api/stripe/webhook`, listen to **your account**, event `checkout.session.completed`. Copy its signing secret.
2. **Add endpoint** again, same URL, listen to **Connected accounts**, event `account.updated`. Copy its signing secret.
3. Vercel → **Settings → Environment Variables:** `STRIPE_WEBHOOK_SECRET=whsec_first,whsec_second` → **Deployments → Redeploy**.

### 6. Deadline job
1. GitHub → **bbhatt03/Vouch → Settings → Secrets and variables → Actions:** add `APP_URL` (`https://<your-domain>`) and `CRON_SECRET` (from `.env.production.local`).
2. **Actions → SLA sweep → Run workflow.** A green check means it works; it then runs every 5 minutes.

### 7. Test the live site (still Stripe test mode)
Sign up with a real email and confirm it, verify a `.edu`, become a reviewer with a real company email from the companies list and set up payouts with Stripe test data, then order a review with card `4242 4242 4242 4242`, review it, accept the connection and chat.

### 8. Go live with real money
1. Add Terms of Service and Privacy Policy pages and have them reviewed.
2. Activate your Stripe account (business and bank details).
3. Redo Connect in **live** mode with the same answers, and turn on **Accounts v1 support** in live mode.
4. Recreate both webhooks in live mode.
5. In Vercel, swap in `sk_live_…`, `pk_live_…` and the live webhook secrets, then redeploy.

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

## Future considerations (founder analysis, October 2026)

The full analysis is in [`founder/`](founder/). Start with [`summary.md`](founder/summary.md), then [`one-pager.md`](founder/one-pager.md) and [`business-plan.md`](founder/business-plan.md). The buyer panels are **simulated people** and every volume and cost figure is an **estimate**: use them to find problems, not as a forecast. Confirm the big calls with real students before spending.

### Verdict: Not yet
Computed by the plan tool, not written by hand. Three of four checks pass:
- ✓ Each order makes money: $1.52 left on a $19 order (8%).
- ✗ Year 1: a $70 operating loss (estimate).
- ✓ Break-even is about 1 order a day, against an estimated capacity of 3.
- ✓ 34% of simulated buyers buy (the bar is 25%).

### What each step found
- **Board** ([board.md](founder/board.md)): 3 "fund if", 0 pass, average 5/10. The shared top risk is reviewer supply: getting enough reviewers per company and keeping them active.
- **Competitors** ([competitors.md](founder/competitors.md)): human resume reviews cost $33 to $490 (median $129), and many students use free options. Nobody sells a cheap review from a verified insider at your target company; that is the gap. Biggest threat: Prepfully (async reviews, large coach network).
- **Applicant panel** ([results](founder/applicants/panel/results.md)): 34% buy. Recent grads (50%), upperclassmen (45%) and "pays for an edge" students (75%) buy. Free-only and AI-first students never buy. Top reasons to pass: "a review isn't a referral", free alternatives (ChatGPT, career center, Reddit), and 48 hours being too slow.
- **Reviewer panel** ([results](founder/reviewers/panel/results.md)): 24% sign up, 39% among students back from internships, 0 to 15% among alumni. The main blocker is not pay: it is fear of using a work email for a paid side gig and not knowing whether the employer allows it.
- **Pricing and offer** ([pricing.md](founder/pricing.md), [offer.md](founder/offer.md)): recommended applicant price $19 (from $15) and reviewer pay $14 (from $12), packaged as "The Insider Read" with a quality guarantee (a weak review is redone or refunded). Re-tested on the same 20 personas per side, it did not change anyone's mind: it held buyers at the higher price, but the blockers are about who you sell to, not the wording.
- **CFO** ([cfo.md](founder/cfo.md), [sources](founder/cfo-sources.md)): Stripe Connect fees ($2 per active reviewer per month plus a payout fee) eat much of the margin. Cash needed before it pays for itself: about $1,192 (estimate). Reviewer pay at $12, a 5% guarantee-claim rate and monthly payouts together would turn year 1 positive by about $836.
- **Marketing, brand, ops, launch** ([marketing.md](founder/marketing.md), [brand.md](founder/brand.md), [ops.md](founder/ops.md), [launch.md](founder/launch.md)): organic campus channels first (the most you can pay to win a buyer is about $1.67), a reviewer-recruiting playbook, a manual redo/refund process, and a dated launch plan.

### Decisions to make
1. **Check the name.** A student career-introductions product called "Vouch" (getvouch.xyz) was listed in February 2026, and search results show existing VOUCH trademark records that could not be confirmed. Run a USPTO search and get a lawyer's view before spending on branding. Fallback name: "Insider Read".
2. **Prices.** The app still charges $15 and pays $12. Do not switch to $19 / $14 until the pilot tests $15 against $19 with real buyers ($19 wins unless it converts at under 55% of the $15 rate).
3. **Reviewer verification.** Requiring a current work email is the biggest supply blocker. Consider also accepting an offer letter or intern badge, checked by hand. This is a product change to build and validate.
4. **Who to sell to.** Target upperclassmen, recent grads and deadline-driven students; lead with speed (24-hour Express). Do not spend on free-only or AI-first students.
5. **Referrals.** Many applicants want a guaranteed referral or interview. Vouch must never promise one or sell one; keep saying "a better shot at a referral" and keep connecting optional.

### Next steps
- **This week:** message 30 students back from internships at one campus about becoming reviewers (supply first), and run the USPTO check on "Vouch".
- **First real-world test** (paid pilot at one campus, November 9 to 22, 2026): succeeds if there are at least 12 paid orders at $19 from 150 or more unique checkout visitors (8%+ conversion), at least 10 reviewers with payouts enabled across at least 8 companies, every order delivered in 48 hours or refunded automatically, and fewer than 2 quality claims per 10 orders.
- **Build before the offer goes live:** the quality-claim (redo or refund) flow, a one-page employer-policy checklist and HR note for reviewers, and the new prices in `src/lib/pricing.ts` if the pilot supports them.
- **Later:** same-school reviewer matching, reviewer ratings, an admin console, sample reviews, and migrating payouts to Stripe Accounts v2.
