# Vouch — Setup & Deployment Guide

Vouch runs on the same services locally and in production; only the environment variables change.

| Concern | Locally | In production |
| --- | --- | --- |
| Database, Auth, Realtime, file storage | Supabase (local, in Docker) | Supabase (cloud project) |
| Payments + reviewer payouts | Stripe **test mode** + Stripe CLI | Stripe (test mode first, then live) |
| Email (sign-up confirmations, codes, notifications) | Supabase's local mail inbox (Mailpit) | Resend (SMTP) |
| Web app | `npm run dev:all` on your Mac | Vercel (or any Node host) |
| Deadline job (reassign, refunds, retries) | `npm run worker` (included in `dev:all`) | GitHub Actions every 5 min (`.github/workflows/sla-sweep.yml`) |

---

## Part A — Run everything locally (real Supabase + real Stripe test mode)

### A1. One-time installs
1. **Docker Desktop**: https://www.docker.com/products/docker-desktop/ — open it and leave it running (local Supabase runs inside it).
2. **Node 24** (already installed on this Mac).
3. **Stripe CLI**:
   ```bash
   brew install stripe/stripe-cli/stripe
   ```

### Fastest path
Run `npm run setup` — it does A2–A5 for you (you only click "Allow" for the Stripe CLI and paste your test secret key once).

### A2. Install and start local Supabase
```bash
cd /Users/bhrugub/Vouch
npm install
cp -n .env.example .env.local      # skip if .env.local already exists
npm run db:start
```
`db:start` prints the local keys. Put them in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL` = `API URL` (http://127.0.0.1:54321)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `anon key`
- `SUPABASE_SERVICE_ROLE_KEY` = `service_role key`

(Run `npx supabase status` any time to see them again. These local keys are public demo values, not secrets.)

Local Supabase gives you:
- **Studio** (browse tables, users, storage): http://127.0.0.1:54323
- **Mail inbox** (every email the app sends): http://127.0.0.1:54324

### A3. Create a Stripe account and get test keys
1. Sign up at https://dashboard.stripe.com/register (no business activation needed for test mode).
2. Turn on **Test mode** (toggle in the dashboard).
3. **Developers → API keys** → copy:
   - Publishable key `pk_test_…` → `.env.local` `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - Secret key `sk_test_…` → `.env.local` `STRIPE_SECRET_KEY`
4. **Connect → Get started** (still in test mode): Buyers will purchase from you → Payouts can be split between sellers → On-demand services → Onboarding hosted by Stripe → Express Dashboard → Confirm. Then turn on **Accounts v1 support**: https://dashboard.stripe.com/settings/developers/api-policies/feat_accounts_v1_support. (Needed for reviewer payouts.)

### A4. Get the local webhook secret
```bash
stripe login
stripe listen --events checkout.session.completed,account.updated --forward-to localhost:3000/api/stripe/webhook
```
Copy the printed `whsec_…` into `.env.local` `STRIPE_WEBHOOK_SECRET`, then press Ctrl+C. (This secret stays the same on this machine.)

Leave `PAYMENTS_PROVIDER=` empty — Vouch uses Stripe automatically when `STRIPE_SECRET_KEY` is set.

### A5. Load the database and demo accounts
```bash
npm run db:reset        # applies all migrations + companies/tags seed
npm run seed:demo       # demo applicant + reviewers; prints logins and the demo password
```

### A6. Start everything
```bash
npm run dev:all:stripe  # web app + deadline job + Stripe webhook forwarding
```
Open http://localhost:3000.

### A7. Try the full loop
- **Sign up** with any email → the confirmation email is in http://127.0.0.1:54324.
- **Student badge**: verify any `@something.edu` address (the code arrives in the same inbox).
- **Reviewer**: switch to Reviewer Mode → verify a work email at a seeded company. For local testing use `you@acme.test` or `you@globex.test`.
- **Pay**: card `4242 4242 4242 4242`, any future expiry, any CVC, any ZIP.
- **Reviewer payouts**: Reviewer → Payouts → Set up payouts → Stripe test onboarding. Use Stripe's test-data option, or: SMS code `000000`, SSN `000-00-0000`, routing `110000000`, account `000123456789`.
- **Dictation** needs Chrome, Edge or Safari and microphone permission.
- Check money movement in the Stripe dashboard (test mode): Payments, Connect → Accounts, Balance → Transfers.

### A8. Tests
```bash
npm run typecheck && npm run lint
npm test                                        # unit + integration (needs local Supabase)
npm run test:e2e                                # browser tests (fake checkout)
scripts/stripe-listen.sh 3100 &                           # forward webhooks to the test server
E2E_PAYMENTS=stripe npm run test:e2e -- stripe-checkout   # real Stripe test checkout
```

---

## Part B — Deploy (when you're ready to go public)

You will need: a domain name (for sending email), a GitHub account (repo already at github.com/bbhatt03/Vouch), and free accounts at Supabase, Vercel, and Resend.

### B1. Supabase cloud project
1. https://supabase.com/dashboard → **New project**. Pick a region near your users; save the **database password**.
2. Push the schema, security rules, storage bucket and seed data from this repo:
   ```bash
   npx supabase login
   npm run db:link -- --project-ref <your-project-ref>   # ref is in the project URL
   npm run db:push                                      # migrations + companies/tags seed
   ```
3. **Project Settings → API Keys** → copy the project URL, the `anon` key and the `service_role` key (Legacy API keys tab) for B4.
4. **Authentication → URL Configuration**:
   - Site URL: `https://<your-domain>`
   - Redirect URLs: add `https://<your-domain>/**`
5. **Authentication → Providers → Email**: keep **Confirm email** on.
6. **Authentication → Emails → SMTP Settings**: enable custom SMTP with the Resend values from B2 (Supabase's built-in mailer only sends a few emails per hour).
7. **Companies list**: reviewers can only verify with a work-email domain in the `companies` table. The seed adds Google, Meta, Capital One, Amazon, Microsoft, Goldman Sachs, JPMorgan Chase, Stripe, McKinsey, Deloitte (plus `acme.test`/`globex.test` for testing — delete those two rows in production via Table Editor). Add more companies in **Table Editor → companies**.

### B2. Resend (email)
1. https://resend.com → sign up → **Domains → Add domain** → add the DNS records it shows at your domain registrar → wait for "Verified".
2. **API Keys → Create** → copy the key.
3. SMTP values (used in both B1.6 and B4): host `smtp.resend.com`, port `465`, username `resend`, password = the API key, sender `Vouch <no-reply@your-domain>`.

### B3. Stripe webhooks for the live site
In the Stripe dashboard (start in **test mode**; repeat in live mode when you launch):
1. **Developers → Webhooks → Add endpoint** — URL `https://<your-domain>/api/stripe/webhook`, event `checkout.session.completed`. Copy its signing secret.
2. **Add another endpoint** — same URL, select **"Events on Connected accounts"**, event `account.updated`. Copy its signing secret.
3. `STRIPE_WEBHOOK_SECRET` = both secrets, comma-separated: `whsec_platform,whsec_connect`.
4. For real money: activate your Stripe account, complete the Connect platform profile in live mode, and switch to the `sk_live_…` / `pk_live_…` keys and live webhook secrets.

### B4. Vercel (hosting)
1. https://vercel.com → **Add New → Project** → import `bbhatt03/Vouch`. Framework: Next.js (defaults are fine).
2. Before the first deploy, add **Environment Variables** (Production):

| Variable | Value |
| --- | --- |
| `APP_URL` | `https://<your-domain>` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key |
| `HASH_PEPPER` | output of `openssl rand -hex 32` (never change it after launch) |
| `CRON_SECRET` | output of `openssl rand -hex 32` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | `smtp.resend.com` / `465` / `resend` / Resend API key |
| `MAIL_FROM` | `Vouch <no-reply@your-domain>` |
| `STRIPE_SECRET_KEY` | `sk_test_…` (later `sk_live_…`) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` (later `pk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_platform,whsec_connect` from B3 |
| `INBOUND_EMAIL_DOMAIN`, `INBOUND_SECRET` | leave unset unless you set up inbound email (see notes) |

   Do **not** set `PAYMENTS_PROVIDER` or `ALLOW_TEST_CLOCK` in production.
3. **Deploy**, then **Settings → Domains** → add your domain and follow the DNS instructions.

### B5. Turn on the deadline job
GitHub → `bbhatt03/Vouch` → **Settings → Secrets and variables → Actions → New repository secret**:
- `APP_URL` = `https://<your-domain>`
- `CRON_SECRET` = the same value as in Vercel

The `SLA sweep` workflow then runs every 5 minutes (check the **Actions** tab; you can also click **Run workflow**). GitHub pauses scheduled workflows in repos with no activity for 60 days — re-enable from the Actions tab if that happens. (On Vercel Pro you can use Vercel Cron instead.)

### B6. Smoke-test production
Sign up → confirm email → verify a student email → become a reviewer with a real company email → order a review with card `4242…` (test keys) → review it → check payout and connection/chat. Then switch Stripe to live keys.

---

## Notes
- **Inbound-email verification** ("I'll send an email" tab) needs an inbound email provider (e.g. Postmark inbound) plus a small adapter that maps the provider's SPF/DKIM results to `SpfPass`/`DkimPass`. Until then, use the "Email me a code" method, which works everywhere.
- **Resume storage** uses Supabase Storage (private bucket, short-lived signed links). Swapping to Cloudflare R2 is optional.
- **Switching from fake checkout to Stripe locally**: run `npm run db:reset && npm run seed:demo` so no fake payment ids remain.
- **Known limitations** are listed in the README.
