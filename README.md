# CampusCue

CampusCue is a peer resume-review marketplace. Applicants (typically students) upload a resume, which is redacted entirely in the browser before anything leaves their machine, and order a review from a verified working professional: either general feedback or a specialized review matched to a target company, industry and weighted role mix. Reviewers annotate the resume with pins and record spoken feedback through the browser's speech recognition, with authenticity checks that keep the feedback human and original.

Reviewers earn per review through Stripe Connect payouts. Optional add-ons include Priority Express (24h), a cover letter / cold DM audit, direct reviewer selection and a V2 re-review token. When a reviewer flags a high-potential candidate, the applicant can accept a connection, which unmasks both parties and opens a chat. SLAs, reassignments and automatic refunds are enforced by a background sweep.

The full design lives in [`docs/superpowers/specs/2026-10-10-campuscue-design.md`](docs/superpowers/specs/2026-10-10-campuscue-design.md).

## Prerequisites

- Node 24 and npm
- Docker Desktop, running (local Supabase stack)
- Optional: Stripe CLI for real Stripe test mode: `brew install stripe/stripe-cli/stripe`

## Quick start

```bash
npm install
cp .env.example .env.local
npm run db:start        # copy anon + service_role keys into .env.local
npm run db:reset        # migrations + seed
npm run seed:demo       # optional demo accounts
npm run dev:all         # web + SLA worker on http://localhost:3000
```

- Mail catcher (Mailpit): http://127.0.0.1:54324. Confirmation and OTP emails land here.
- Supabase Studio: http://127.0.0.1:54323

With no Stripe keys the app uses a built-in fake payments provider (a "Test checkout" page and a fake Connect onboarding), so the whole flow works offline.

`npm run seed:demo` is idempotent and creates `applicant@demo.test` (student-verified), `reviewer.acme@demo.test` (payouts enabled) and `reviewer.globex@demo.test`. It prints the accounts and the shared local demo password.

## Adding your keys at the end

### Stripe (test mode)

1. In `.env.local` set:
   - `STRIPE_SECRET_KEY` (`sk_test_...`)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_...`)
   - `STRIPE_WEBHOOK_SECRET`: the `whsec_...` value printed by `stripe listen` (run `stripe login` once first).
2. Enable **Connect** in the Stripe dashboard (test mode), required for reviewer payouts.
3. Run `npm run db:reset && npm run seed:demo`. Demo reviewers created in fake mode carry fake Connect account ids (`fake_acct_...`) that Stripe rejects; the reset removes them and the seed (which skips fake ids when Stripe is active) recreates the demo accounts so reviewers onboard through real Stripe Connect. Skipping this step makes payouts fail.
4. Run `npm run dev:all:stripe` (web + SLA worker + `stripe listen` forwarding to `/api/stripe/webhook`).

If `PAYMENTS_PROVIDER` is unset, the app uses Stripe when `STRIPE_SECRET_KEY` is set and the fake provider otherwise (outside production only: in production it refuses to start payments unless `STRIPE_SECRET_KEY` or `PAYMENTS_PROVIDER=fake` is set). Set `PAYMENTS_PROVIDER=fake` to force the fake one; any other value is an error.

### Production (later)

- **Supabase:** create a project; set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; push the migrations in `supabase/migrations`.
- **Email:** Resend SMTP credentials in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`; also configure Supabase Auth SMTP.
- **Storage:** resumes use Supabase Storage. To use Cloudflare R2 (or any S3-compatible store), swap the storage calls in `src/server/resumes.ts` for an S3 client.
- **`HASH_PEPPER`:** a long random secret. Changing it invalidates all stored email hashes.
- **`CRON_SECRET`:** set it and schedule `POST /api/cron/sla` with `Authorization: Bearer $CRON_SECRET` (for example Vercel Cron every minute). Never set `ALLOW_TEST_CLOCK` in production.
- Also set `APP_URL`, `INBOUND_EMAIL_DOMAIN` and `INBOUND_SECRET` for inbound-email verification.

## Testing

```bash
npm run typecheck && npm run lint
npm test                       # unit + integration (needs local Supabase)
npm run test:e2e               # Playwright on :3100, fake payments; Stripe spec is skipped
E2E_PAYMENTS=stripe npm run test:e2e -- stripe-checkout   # needs Stripe test keys and `npm run stripe:listen`
```

## Architecture

One Next.js 16 App Router app. Business logic is in `src/server/*` (server-only modules used by server actions and route handlers) and pure, unit-tested modules in `src/lib/*`. Local Supabase provides Postgres with RLS, Auth, Realtime, Storage and the mail catcher. Matching, eligibility and the atomic claim are Postgres functions. Payments sit behind a `PaymentsProvider` interface with Stripe and fake implementations. `scripts/worker.ts` calls the SLA sweep every minute locally.

## Privacy guarantees

- **Redaction:** PII detection, burn-in and rasterization happen in the browser. The original PDF is never uploaded; the server rejects any PDF that still has extractable text or metadata.
- **Hashing:** work and student emails are never stored. Only `sha256(HASH_PEPPER + lower(trim(email)))` and the domain are kept.
- **Zero audio:** speech recognition runs in the browser. CampusCue stores only the text segments, never audio. Note that Chrome's Web Speech API sends audio to the browser vendor's speech service.

## Known limitations

- Dictation authenticity checks capture client-side and are re-validated server-side, but a determined user could forge segments. This is friction, not proof.
- Rasterized redaction makes PDFs larger and removes text selectability.
- Inbound-email verification cannot be truly exercised on localhost; it is covered by simulation (`scripts/simulate-inbound.ts`).
- Stripe Connect must be enabled on your Stripe test account for payouts.
- Out of scope for v1: admin console, reviewer ratings, adding companies via UI, Deepgram fallback, pgvector, mobile-native apps, production deploy automation.
