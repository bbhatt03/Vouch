# Vouch

Vouch is a peer resume-review marketplace. Applicants (typically students) upload a resume, which is redacted entirely in the browser before anything leaves their machine, and order a review from a verified working professional: either general feedback or a specialized review matched to a target company, industry and weighted role mix. Reviewers annotate the resume with pins and record spoken feedback through the browser's speech recognition, with authenticity checks that keep the feedback human and original.

Reviewers earn per review through Stripe Connect payouts. Optional add-ons include Priority Express (24h), a cover letter / cold DM audit, direct reviewer selection and a V2 re-review token. When a reviewer flags a high-potential candidate, the applicant can accept a connection, which unmasks both parties and opens a chat. SLAs, reassignments and automatic refunds are enforced by a background sweep.

The full design lives in [`docs/DESIGN.md`](docs/DESIGN.md).

## Prerequisites

- Node 24 and npm
- Docker Desktop, running (local Supabase stack)
- Stripe CLI for Stripe test mode: `brew install stripe/stripe-cli/stripe` (or the prebuilt binary from github.com/stripe/stripe-cli/releases)

## Quick start

```bash
npm install
npm run setup            # starts Docker + local Supabase, writes .env.local, connects Stripe test mode, loads demo data
npm run dev:all:stripe   # web + SLA worker + Stripe webhook forwarding on http://localhost:3000
```

`npm run setup` only stops twice: click "Allow" for the Stripe CLI, and paste your Stripe test secret key. Without Stripe, skip setup's Stripe step and use `npm run dev:all` (fake checkout).

- Mail catcher (Mailpit): http://127.0.0.1:54324. Confirmation and OTP emails land here.
- Supabase Studio: http://127.0.0.1:54323

With no Stripe keys the app uses a built-in fake payments provider (a "Test checkout" page and a fake Connect onboarding), so the whole flow works offline.

`npm run seed:demo` is idempotent and creates `applicant@demo.test` (student-verified), `reviewer.acme@demo.test` (payouts enabled) and `reviewer.globex@demo.test`. It prints the accounts and the shared local demo password.

## Stripe, Supabase cloud, email and deployment

**Full step-by-step guide: [docs/SETUP.md](docs/SETUP.md)**: local Supabase + Stripe test mode (Part A), then Supabase cloud, Resend, Stripe webhooks, Vercel and the deadline job (Part B).

Short version for local Stripe: put `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` and the `whsec_…` from `stripe listen` (as `STRIPE_WEBHOOK_SECRET`) in `.env.local`, enable Connect in the Stripe dashboard, run `npm run db:reset && npm run seed:demo`, then `npm run dev:all:stripe`. Without Stripe keys the app uses a built-in fake checkout (never in production).

## Testing

```bash
npm run typecheck && npm run lint
npm test                       # unit + integration (needs local Supabase)
npm run test:e2e               # Playwright on :3100, fake payments; Stripe spec is skipped
scripts/stripe-listen.sh 3100 &                           # forward Stripe webhooks to the test server
E2E_PAYMENTS=stripe npm run test:e2e -- stripe-checkout   # real Stripe test checkout
```

## Architecture

One Next.js 16 App Router app. Business logic is in `src/server/*` (server-only modules used by server actions and route handlers) and pure, unit-tested modules in `src/lib/*`. Local Supabase provides Postgres with RLS, Auth, Realtime, Storage and the mail catcher. Matching, eligibility and the atomic claim are Postgres functions. Payments sit behind a `PaymentsProvider` interface with Stripe and fake implementations. `scripts/worker.ts` calls the SLA sweep every minute locally.

## Privacy guarantees

- **Redaction:** PII detection, burn-in and rasterization happen in the browser. The original PDF is never uploaded; the server rejects any PDF that still has extractable text or metadata.
- **Hashing:** work and student emails are never stored. Only `sha256(HASH_PEPPER + lower(trim(email)))` and the domain are kept.
- **Zero audio:** speech recognition runs in the browser. Vouch stores only the text segments, never audio. Note that Chrome's Web Speech API sends audio to the browser vendor's speech service.

## Known limitations

- Dictation authenticity checks capture client-side and are re-validated server-side, but a determined user could forge segments. This is friction, not proof.
- Rasterized redaction makes PDFs larger and removes text selectability.
- Inbound-email verification cannot be truly exercised on localhost; it is covered by simulation (`scripts/simulate-inbound.ts`).
- Stripe Connect must be enabled on your Stripe account, with **Accounts v1 support** turned on (Settings → Developers → API policies). Migrating payouts to Stripe Accounts v2 is a future task.
- Out of scope for v1: admin console, reviewer ratings, adding companies via UI, Deepgram fallback, pgvector, mobile-native apps, production deploy automation.
