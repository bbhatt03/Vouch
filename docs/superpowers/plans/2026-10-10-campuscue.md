# CampusCue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the CampusCue peer resume-review marketplace end to end, running fully on localhost (local Supabase + Stripe test mode or a built-in fake payments provider), with unit, integration, and Playwright E2E coverage.

**Architecture:** One Next.js 16 App Router app (TypeScript). Business logic lives in `src/server/*` (server-only modules called from server actions / route handlers) and pure, unit-tested modules in `src/lib/*`. Local Supabase (Docker) provides Postgres + RLS, Auth, Realtime, Storage, and a local mail catcher. Matching, eligibility and atomic claim are Postgres functions. Payments go through a `PaymentsProvider` interface with a Stripe implementation and a fake implementation (used automatically when no Stripe key is configured, and in tests).

**Tech Stack:** Next.js 16.4, React 19, TypeScript 5 (strict), Tailwind CSS v4, `motion` (Framer Motion), `@supabase/supabase-js` + `@supabase/ssr` 0.12, Supabase CLI 2.x via `npx supabase`, `pdfjs-dist` 6.x, `pdf-lib` 1.17, `stripe` 23, `zod`, `nodemailer`, Vitest, Playwright, `concurrently`, `tsx`.

**Spec:** `docs/superpowers/specs/2026-10-10-campuscue-design.md` (read it before starting any task).

## Global Constraints

- Node 24, npm. Repo root `/Users/bhrugub/Vouch`. Remote `origin` = `https://github.com/bbhatt03/Vouch.git`, branch `main`. **Commit AND `git push` after every task.** Commit messages end with a blank line then `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- TypeScript `strict: true`. No `any` except at third-party boundaries (comment why).
- Next.js 16 conventions: request interception file is `src/proxy.ts` exporting `proxy` (not `middleware.ts`); route `params`/`searchParams` are `Promise`s and must be awaited; Turbopack is the default bundler. When unsure about a Next 16 API, read `node_modules/next/dist/docs/` (if present) or the upgrade guide rather than guessing.
- All secrets come from env vars; `.env.example` documents every one. `.env.local` is git-ignored. The app must boot with **no Stripe keys** (fake payments) so the user can add keys at the end.
- Payments provider selection: `PAYMENTS_PROVIDER` env = `stripe` | `fake`; if unset → `stripe` when `STRIPE_SECRET_KEY` is set, else `fake`.
- Prices (cents), from spec §6: standard 1500 (fee 300, reviewer 1200); direct 2500 (500/2000); express +1000 (0/1000); cover letter +1000 (200/800); V2 token +500 (100/400, reviewer part deferred to the child review).
- SLA (spec §7): hard deadline = paid + 48h; express deadline = paid + 24h; claim window = min(claimed + 12h, hard deadline); reassign at most once; refunds per spec.
- Matching (spec §5): `S = 0.3·Sim_domain + 0.5·Σ(w_i/100·TagMatch_i) + 0.2·SLA_score`; specialized visibility requires ≥1 shared role tag and `S ≥ 0.5`.
- Transcript rules (spec §8): ≥75 speech words; typed ≤30% of total words; ≤4 speech words/sec; speech span ≥20 s; paste/drop blocked; ≥3 pins.
- Redaction (spec §4): original PDF never uploaded; uploaded PDF must have zero extractable text and empty Title/Author/Subject/Keywords/Creator/Producer; ≤10 MB; ≤5 pages.
- Raw work/student emails are never persisted; only `sha256(HASH_PEPPER + lower(trim(email)))` hashes and domains.
- Every table has RLS enabled. Privileged writes use the service-role client inside `src/server/*` only (files start with `import 'server-only'`).
- UI: Tailwind, accessible labels, `data-testid` attributes on everything E2E touches (names given in tasks). Copy uses "CampusCue".
- Every task ends green on: `npm run typecheck && npm run lint && npm run test:unit` plus that task's integration/E2E specs.

## Review Focus

1. **Encrypted, corrupt, image-only or >5-page PDFs** → Redaction Studio shows a clear error and uploads nothing (Task 8 adds an E2E for a non-PDF and a 6-page PDF; Task 7 unit-tests the server inspector rejecting text/metadata).
2. **Two reviewers clicking "Start Review" at the same moment** → exactly one wins; the loser sees "Ticket already claimed" (Task 10 integration race test).
3. **Stripe/fake webhook delivered twice, or after the SLA worker already refunded** → no double-queue, no double refund, no transfer on a refunded ticket (Task 12 idempotency test; Task 18 refunded-then-late-submit test).
4. **Reviewer switches tabs/loses mic permission mid-dictation, or the browser lacks SpeechRecognition** → existing segments are kept, the studio shows the error and a retry, unsupported browsers see the blocking notice (Task 16 unit tests for the engine wrapper error mapping; Task 17 E2E for the unsupported notice).
5. **A user tries to verify a work/student email already used by another account, or reviews their own ticket** → rejected with a clear message (Task 4 integration duplicate-hash test; Task 10 integration self-review eligibility test).

---

## File Structure

```
.env.example                      # every env var, documented
next.config.ts                    # serverExternalPackages, image/body limits
playwright.config.ts
vitest.config.ts                  # projects: unit (node/jsdom) + integration (node)
scripts/
  copy-pdf-worker.mjs             # copies pdfjs worker into public/
  worker.ts                       # local SLA cron loop
  seed-demo.ts                    # creates demo accounts via admin API
  simulate-inbound.ts             # posts fake inbound verification email
  make-fixture-resume.ts          # generates tests/fixtures/resume.pdf
supabase/
  config.toml                     # from `supabase init`, edited
  migrations/0001_core.sql        # schema + RLS + storage bucket
  migrations/0002_matching.sql    # eligibility, match_score, queue, claim, auto-accept
  migrations/0003_identity.sql    # reviewer cards, counterpart identity, realtime
  seed.sql                        # companies + tags
src/
  proxy.ts                        # Supabase session refresh + auth gating
  app/
    layout.tsx, page.tsx, globals.css
    auth/{signup,login,check-email}/page.tsx, auth/callback/route.ts, auth/logout/route.ts
    applicant/page.tsx                         # dashboard: active reviews
    applicant/resumes/page.tsx                 # list
    applicant/resumes/new/page.tsx             # Redaction Studio
    applicant/reviews/new/page.tsx             # wizard
    applicant/reviews/[id]/page.tsx            # status + result + V2
    applicant/verify-student/page.tsx
    reviewer/page.tsx                          # queue dashboard
    reviewer/verify/page.tsx, reviewer/tags/page.tsx, reviewer/payouts/page.tsx
    reviewer/review/[ticketId]/page.tsx        # canvas
    connections/page.tsx, connections/[id]/page.tsx
    dev/fake-checkout/page.tsx, dev/fake-onboarding/page.tsx
    api/resumes/route.ts, api/resumes/[id]/url/route.ts
    api/stripe/webhook/route.ts, api/cron/sla/route.ts, api/verify/inbound/route.ts
    api/dev/fake-checkout-complete/route.ts, api/dev/fake-onboarding-complete/route.ts
  components/                     # see tasks
  lib/
    result.ts, clock.ts, env.ts, database.types.ts (generated)
    pricing.ts, sla.ts, match-score.ts
    redaction/{types.ts,pii-detect.ts,burn.ts,rasterize.ts,pdfjs-client.ts}
    dictation/{transcript.ts,speech-engine.ts}
    supabase/{browser.ts,server.ts,admin.ts}
  server/
    hashing.ts, mailer.ts, auth.ts, verification.ts, reviewer.ts
    pdf-inspect.ts, resumes.ts
    payments/{types.ts,stripe.ts,fake.ts,index.ts}
    tickets.ts, matching.ts, realtime.ts, reviews.ts, sla-worker.ts, payouts.ts, connections.ts
tests/
  unit/*.test.ts
  integration/*.test.ts, integration/helpers.ts
  e2e/*.spec.ts, e2e/helpers/{mailbox.ts,users.ts,mock-speech.ts}
  fixtures/resume.pdf
```

## Shared Interfaces (referenced by many tasks — use these exact names)

```ts
// src/lib/result.ts
export type AppError = { code: string; message: string };
export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (code: string, message: string): { ok: false; error: AppError } => ({ ok: false, error: { code, message } });

// src/lib/clock.ts
export function now(): Date; // returns new Date(); single seam for time

// src/lib/pricing.ts
export type LineItemKey = 'standard' | 'direct' | 'express' | 'cover_letter' | 'v2_token';
export type LineItem = { key: LineItemKey; label: string; priceCents: number; platformCents: number; reviewerCents: number };
export type QuoteOptions = { direct: boolean; express: boolean; coverLetter: boolean; v2Token: boolean };
export type Quote = { lineItems: LineItem[]; priceCents: number; platformFeeCents: number; reviewerPayoutCents: number; deferredPayoutCents: number };
export function quote(opts: QuoteOptions): Quote;
export const V2_CHILD_PAYOUT_CENTS = 400;
export const EXPRESS_REFUND_CENTS = 1000;

// src/lib/dictation/transcript.ts
export type Segment = { id: string; source: 'speech' | 'typed'; originalText: string; text: string; startedAt: number; endedAt: number };
export type TranscriptRules = { minSpeechWords: number; maxTypedRatio: number; maxWordsPerSecond: number; minSpeechSpanMs: number };
export const DEFAULT_RULES: TranscriptRules; // {75, 0.3, 4, 20000}
export type TranscriptStats = { speechWords: number; typedWords: number; totalWords: number; speechDurationMs: number; speechSpanMs: number };
export function analyzeTranscript(segments: Segment[]): TranscriptStats;
export function validateTranscript(segments: Segment[], rules?: TranscriptRules): { ok: boolean; stats: TranscriptStats; errors: string[] };
export function finalText(segments: Segment[]): string;

// src/lib/redaction/types.ts
export type TextItem = { page: number; str: string; x: number; y: number; w: number; h: number; fontSize: number }; // PDF user-space, origin bottom-left
export type PageInfo = { page: number; width: number; height: number };
export type RedactionBox = { page: number; x: number; y: number; w: number; h: number; reason: RedactionReason };
export type RedactionReason = 'email' | 'phone' | 'url' | 'linkedin' | 'github' | 'address' | 'name' | 'manual';

// src/server/payments/types.ts
export interface PaymentsProvider {
  name: 'stripe' | 'fake';
  createCheckout(req: { ticketId: string; lineItems: LineItem[]; successUrl: string; cancelUrl: string }): Promise<{ sessionId: string; url: string }>;
  transfer(req: { amountCents: number; destinationAccountId: string; ticketId: string }): Promise<{ transferId: string }>;
  refund(req: { paymentIntentId: string; amountCents: number }): Promise<{ refundId: string }>;
  createConnectAccount(req: { userId: string }): Promise<{ accountId: string }>;
  onboardingLink(req: { accountId: string; returnUrl: string; refreshUrl: string }): Promise<{ url: string }>;
  getAccountStatus(accountId: string): Promise<{ payoutsEnabled: boolean }>;
}
// src/server/payments/index.ts
export function getPayments(): PaymentsProvider;
export function paymentsMode(): 'stripe' | 'fake';
export function setPaymentsForTesting(p: PaymentsProvider | null): void;
```

---
## Phase 1 — Foundation

### Task 1: Scaffold Next.js app and tooling

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `.env.example`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/lib/result.ts`, `src/lib/clock.ts`, `src/lib/env.ts`, `scripts/copy-pdf-worker.mjs`
- Test: `tests/unit/result.test.ts`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `Result`, `ok`, `err` (src/lib/result.ts); `now()` (src/lib/clock.ts); `env` object (src/lib/env.ts) with typed getters listed below; npm scripts listed below.

- [ ] **Step 1: Scaffold.** In the repo root (already contains `docs/` and `.git`), run:
```bash
npx create-next-app@16.4.0 campuscue-tmp --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --turbopack --yes
```
then move its contents (including dotfiles) into the repo root and delete `campuscue-tmp`. Keep the existing `docs/` folder.

- [ ] **Step 2: Install dependencies.**
```bash
npm i @supabase/supabase-js @supabase/ssr pdfjs-dist pdf-lib stripe zod nodemailer motion server-only
npm i -D vitest @vitest/coverage-v8 jsdom @playwright/test tsx concurrently @types/nodemailer supabase dotenv
npx playwright install chromium
```

- [ ] **Step 3: npm scripts** in `package.json`:
```json
{
  "dev": "next dev -p 3000",
  "build": "next build",
  "start": "next start -p 3000",
  "postinstall": "node scripts/copy-pdf-worker.mjs",
  "predev": "node scripts/copy-pdf-worker.mjs",
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "test:unit": "vitest run --project unit",
  "test:int": "vitest run --project integration",
  "test": "vitest run --project unit && vitest run --project integration",
  "test:e2e": "playwright test",
  "db:start": "supabase start",
  "db:stop": "supabase stop",
  "db:reset": "supabase db reset && npm run db:types",
  "db:types": "supabase gen types typescript --local > src/lib/database.types.ts",
  "worker": "tsx scripts/worker.ts",
  "stripe:listen": "stripe listen --forward-to localhost:3000/api/stripe/webhook",
  "seed:demo": "tsx scripts/seed-demo.ts",
  "dev:all": "concurrently -n web,worker -c blue,magenta \"npm run dev\" \"npm run worker\"",
  "dev:all:stripe": "concurrently -n web,worker,stripe -c blue,magenta,green \"npm run dev\" \"npm run worker\" \"npm run stripe:listen\""
}
```

- [ ] **Step 4: `scripts/copy-pdf-worker.mjs`** copies `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` to `public/pdf.worker.min.mjs` (create `public/` if missing; no-op with a warning if source is missing). Add `public/pdf.worker.min.mjs` to `.gitignore`.

- [ ] **Step 5: `next.config.ts`:**
```ts
import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['pdfjs-dist'],
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
};
export default config;
```

- [ ] **Step 6: `.env.example`** (copy to `.env.local` and document in comments):
```bash
# --- App ---
APP_URL=http://localhost:3000
# Random long string; used to hash verification emails/codes. Changing it invalidates existing hashes.
HASH_PEPPER=dev-pepper-change-me
# Shared secret for /api/cron/sla
CRON_SECRET=dev-cron-secret
# Enables ?now= time override on /api/cron/sla (tests only). Never set in production.
ALLOW_TEST_CLOCK=0

# --- Supabase (values printed by `npm run db:start` / `npx supabase status`) ---
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# --- Email (local Supabase mail catcher SMTP; Resend/Postmark SMTP in production) ---
SMTP_HOST=127.0.0.1
SMTP_PORT=54325
SMTP_USER=
SMTP_PASS=
MAIL_FROM="CampusCue <no-reply@campuscue.local>"
INBOUND_EMAIL_DOMAIN=inbound.campuscue.local
# Shared secret the inbound email provider sends in X-Inbound-Secret
INBOUND_SECRET=dev-inbound-secret

# --- Payments ---
# stripe | fake. Unset = stripe if STRIPE_SECRET_KEY is set, otherwise fake.
PAYMENTS_PROVIDER=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

- [ ] **Step 7: `src/lib/env.ts`** — typed accessors that read `process.env` lazily (functions, not top-level constants, so tests can set env): `appUrl()`, `hashPepper()`, `cronSecret()`, `allowTestClock()` (boolean), `supabaseUrl()`, `supabaseAnonKey()`, `supabaseServiceKey()`, `smtp()` → `{host, port, user?, pass?, from}`, `inboundDomain()`, `inboundSecret()`, `stripeSecretKey()` (string|undefined), `stripeWebhookSecret()`, `paymentsProviderSetting()` (`'stripe'|'fake'|undefined`). Required ones throw `Error('Missing env X')` when empty.

- [ ] **Step 8: Write failing test `tests/unit/result.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { ok, err } from '@/lib/result';
describe('result', () => {
  it('wraps data', () => expect(ok(1)).toEqual({ ok: true, data: 1 }));
  it('wraps errors', () => expect(err('x', 'y')).toEqual({ ok: false, error: { code: 'x', message: 'y' } }));
});
```

- [ ] **Step 9: `vitest.config.ts`:**
```ts
import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
loadEnv({ path: '.env.local' });
const alias = { '@': path.resolve(__dirname, 'src'), 'server-only': path.resolve(__dirname, 'tests/stubs/server-only.ts') };
export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], environment: 'node' } },
      { resolve: { alias }, test: { name: 'integration', include: ['tests/integration/**/*.test.ts'], environment: 'node', testTimeout: 30000, fileParallelism: false } },
    ],
  },
});
```
Create `tests/stubs/server-only.ts` as an empty module (`export {};`). Run `npm run test:unit` → FAIL (module missing), then create `src/lib/result.ts` and `src/lib/clock.ts` exactly as in Shared Interfaces → PASS.

- [ ] **Step 10: Playwright config** `playwright.config.ts`: `testDir: 'tests/e2e'`, `fullyParallel: false`, `workers: 1`, `timeout: 120_000`, `use: { baseURL: 'http://localhost:3100', trace: 'retain-on-failure' }`, project chromium, `webServer: { command: 'npm run build && npx next start -p 3100', url: 'http://localhost:3100', reuseExistingServer: !process.env.CI, timeout: 240_000, env: { APP_URL: 'http://localhost:3100', PAYMENTS_PROVIDER: process.env.E2E_PAYMENTS ?? 'fake', ALLOW_TEST_CLOCK: '1' } }`. Load `.env.local` via `dotenv` at top of the config.

- [ ] **Step 11: Landing page + smoke E2E.** `src/app/page.tsx`: hero "CampusCue — Verified peer resume reviews, $15 flat", three value bullets from the spec (redacted, dictated, 48h), CTA links `Sign up` (`/auth/signup`) and `Log in` (`/auth/login`). `tests/e2e/smoke.spec.ts`:
```ts
import { test, expect } from '@playwright/test';
test('landing renders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /CampusCue/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign up' })).toBeVisible();
});
```

- [ ] **Step 12: Verify** `npm run typecheck && npm run lint && npm run test:unit && npm run test:e2e -- smoke` all pass.

- [ ] **Step 13: Commit & push.** `git add -A && git commit -m "chore: scaffold Next.js app, tooling, env template" && git push`

---

### Task 2: Local Supabase, schema, RLS, seed

**Files:**
- Create: `supabase/config.toml` (via `npx supabase init`), `supabase/migrations/0001_core.sql`, `supabase/seed.sql`, `src/lib/database.types.ts` (generated), `tests/integration/helpers.ts`, `tests/integration/rls.test.ts`
- Modify: `.env.local` (create from `.env.example` with keys from `supabase status`)

**Interfaces:**
- Produces: tables/enums exactly as below; `tests/integration/helpers.ts` exporting `admin()` (service-role client), `createUser(opts?: {fullName?: string; email?: string}) → Promise<{ id: string; email: string; password: string; client: SupabaseClient }>` (creates a confirmed user via admin API and returns a client signed in as that user), `uniqueEmail(prefix='u', domain='example.com')`, `companyByDomain(domain) → {id,name,domain}`, `tagBySlug(slug) → {id,slug,label,kind}`.

- [ ] **Step 1:** `npx supabase init` (answer no to IDE settings). Edit `supabase/config.toml`:
  - `[auth] site_url = "http://localhost:3000"`, `additional_redirect_urls = ["http://localhost:3000/**", "http://localhost:3100/**"]`
  - `[auth.email] enable_confirmations = true`
  - Under the local mail catcher section (`[inbucket]` — Supabase CLI may run Mailpit under this name): `enabled = true`, `port = 54324`, `smtp_port = 54325`.
  - `[storage] file_size_limit = "10MiB"`.
  - `[db.seed] enabled = true, sql_paths = ["./seed.sql"]`.
- [ ] **Step 2:** `npm run db:start`. Copy `API URL`, `anon key`, `service_role key` from output into `.env.local` (`cp .env.example .env.local` first). Open `http://127.0.0.1:54324` once and note whether it is **Mailpit** or **Inbucket** — record it in a comment at the top of `tests/e2e/helpers/mailbox.ts` later (Task 3).

- [ ] **Step 3: Write `supabase/migrations/0001_core.sql`:**
```sql
create extension if not exists pgcrypto with schema extensions;

create type public.app_mode as enum ('applicant','reviewer');
create type public.tag_kind as enum ('industry','role');
create type public.verification_purpose as enum ('student','work');
create type public.verification_method as enum ('otp','inbound');
create type public.feedback_mode as enum ('general','specialized');
create type public.ticket_status as enum ('draft','pending_payment','queued','claimed','submitted','completed','refunded','cancelled');
create type public.payout_status as enum ('none','pending_payout','transferred');
create type public.reviewer_status as enum ('active','vacation');
create type public.connection_status as enum ('pending','accepted','declined');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  handle text not null unique,
  active_mode public.app_mode not null default 'applicant',
  student_verified_at timestamptz,
  student_domain text,
  student_email_hash text unique,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, handle)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          'user-' || substr(replace(new.id::text, '-', ''), 1, 8));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text not null unique
);
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  kind public.tag_kind not null
);

create table public.reviewer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id),
  work_email_hash text not null unique,
  alias text not null unique,
  verified_at timestamptz not null default now(),
  status public.reviewer_status not null default 'active',
  auto_accept boolean not null default false,
  max_slots int not null default 3 check (max_slots between 1 and 10),
  stripe_account_id text,
  payouts_enabled boolean not null default false,
  avg_turnaround_minutes int
);
create table public.reviewer_tags (
  reviewer_id uuid not null references public.reviewer_profiles(user_id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (reviewer_id, tag_id)
);

create table public.email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purpose public.verification_purpose not null,
  method public.verification_method not null,
  domain text,
  email_hash text,
  code_hash text,
  inbound_token text unique,
  expires_at timestamptz not null,
  attempts int not null default 0,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  page_count int not null check (page_count between 1 and 5),
  label text not null default 'Resume',
  created_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  resume_id uuid not null references public.resumes(id),
  parent_ticket_id uuid references public.tickets(id),
  mode public.feedback_mode not null,
  company_id uuid references public.companies(id),
  industry_tag_id uuid references public.tags(id),
  role_weights jsonb not null default '{}'::jsonb,
  direct_reviewer_id uuid references public.reviewer_profiles(user_id),
  express boolean not null default false,
  cover_letter_text text,
  v2_token boolean not null default false,
  v2_token_used boolean not null default false,
  status public.ticket_status not null default 'draft',
  reviewer_id uuid references public.reviewer_profiles(user_id),
  paid_at timestamptz,
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  express_deadline timestamptz,
  hard_deadline timestamptz,
  reassign_count int not null default 0,
  price_cents int not null default 0,
  platform_fee_cents int not null default 0,
  reviewer_payout_cents int not null default 0,
  deferred_payout_cents int not null default 0,
  refunded_cents int not null default 0,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  stripe_transfer_id text,
  payout_status public.payout_status not null default 'none',
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint specialized_needs_weights check (mode = 'general' or role_weights <> '{}'::jsonb)
);
create index tickets_status_idx on public.tickets(status);
create index tickets_reviewer_idx on public.tickets(reviewer_id);
create index tickets_applicant_idx on public.tickets(applicant_id);

create table public.review_pins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  page int not null check (page >= 1),
  x numeric not null check (x >= 0 and x <= 1),
  y numeric not null check (y >= 0 and y <= 1),
  note text not null check (char_length(note) between 1 and 500)
);
create table public.review_transcripts (
  ticket_id uuid primary key references public.tickets(id) on delete cascade,
  segments jsonb not null,
  speech_word_count int not null,
  typed_word_count int not null,
  speech_duration_ms int not null,
  final_text text not null
);
create table public.reviews (
  ticket_id uuid primary key references public.tickets(id) on delete cascade,
  summary text not null default '',
  high_potential boolean not null default false,
  submitted_at timestamptz not null default now()
);
create table public.connections (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.tickets(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  status public.connection_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_connection_idx on public.messages(connection_id, created_at);
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- RLS
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.tags enable row level security;
alter table public.reviewer_profiles enable row level security;
alter table public.reviewer_tags enable row level security;
alter table public.email_verifications enable row level security;
alter table public.resumes enable row level security;
alter table public.tickets enable row level security;
alter table public.review_pins enable row level security;
alter table public.review_transcripts enable row level security;
alter table public.reviews enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.stripe_events enable row level security;

create policy profiles_self_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (active_mode, full_name) on public.profiles to authenticated;

create policy companies_read on public.companies for select to anon, authenticated using (true);
create policy tags_read on public.tags for select to anon, authenticated using (true);

create policy reviewer_self_select on public.reviewer_profiles for select to authenticated using (user_id = auth.uid());
create policy reviewer_self_update on public.reviewer_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.reviewer_profiles from authenticated;
grant update (status, auto_accept) on public.reviewer_profiles to authenticated;

create policy reviewer_tags_self_select on public.reviewer_tags for select to authenticated using (reviewer_id = auth.uid());
create policy reviewer_tags_self_insert on public.reviewer_tags for insert to authenticated with check (reviewer_id = auth.uid());
create policy reviewer_tags_self_delete on public.reviewer_tags for delete to authenticated using (reviewer_id = auth.uid());

create policy resumes_owner_select on public.resumes for select to authenticated using (owner_id = auth.uid());

create policy tickets_party_select on public.tickets for select to authenticated
  using (applicant_id = auth.uid() or reviewer_id = auth.uid());

create policy pins_party_select on public.review_pins for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));
create policy transcripts_party_select on public.review_transcripts for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));
create policy reviews_party_select on public.reviews for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));

create policy connections_party_select on public.connections for select to authenticated
  using (applicant_id = auth.uid() or reviewer_id = auth.uid());

create policy messages_party_select on public.messages for select to authenticated using (
  exists (select 1 from public.connections c where c.id = connection_id and c.status = 'accepted'
          and (c.applicant_id = auth.uid() or c.reviewer_id = auth.uid())));
create policy messages_party_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (select 1 from public.connections c where c.id = connection_id and c.status = 'accepted'
          and (c.applicant_id = auth.uid() or c.reviewer_id = auth.uid())));

-- Storage: private bucket, no policies (server issues signed URLs with service role)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;
```

- [ ] **Step 4: `supabase/seed.sql`** — insert companies (name, domain): Google `google.com`, Meta `meta.com`, Capital One `capitalone.com`, Amazon `amazon.com`, Microsoft `microsoft.com`, Goldman Sachs `gs.com`, JPMorgan Chase `jpmchase.com`, Stripe `stripe.com`, McKinsey `mckinsey.com`, Deloitte `deloitte.com`, **Acme Corp `acme.test`** and **Globex `globex.test`** (test companies for local verification). Tags (slug, label, kind): industry — `tech` Tech/Software, `finance` Finance, `consulting` Consulting, `marketing` Marketing, `healthcare` Healthcare; role — `software-engineering` Software Engineering, `backend-swe` Backend SWE, `frontend-swe` Frontend SWE, `infrastructure` Infrastructure, `devops` DevOps, `data-science` Data Science, `ml-engineering` ML Engineering, `product-management` Product Management, `growth-marketing` Growth Marketing, `quant-dev` Quantitative Developer, `ma-analyst` M&A Analyst, `investment-banking` Investment Banking, `consulting-analyst` Consulting Analyst, `ux-design` UX Design. Use `on conflict do nothing`.

- [ ] **Step 5:** `npm run db:reset` → succeeds and regenerates `src/lib/database.types.ts`.

- [ ] **Step 6: Write `tests/integration/helpers.ts`** (as specified in Interfaces). `createUser` uses `admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })`, then `createClient(url, anonKey, { auth: { persistSession: false } })` + `signInWithPassword`.

- [ ] **Step 7: Write failing-then-passing `tests/integration/rls.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { admin, createUser } from './helpers';

describe('RLS core', () => {
  it('creates a profile on signup and hides other profiles', async () => {
    const a = await createUser({ fullName: 'Ada Applicant' });
    const b = await createUser({ fullName: 'Bob Other' });
    const mine = await a.client.from('profiles').select('*');
    expect(mine.data?.map(p => p.id)).toEqual([a.id]);
    expect(mine.data?.[0].full_name).toBe('Ada Applicant');
    const theirs = await a.client.from('profiles').select('*').eq('id', b.id);
    expect(theirs.data).toEqual([]);
  });
  it('blocks users from setting their own student badge', async () => {
    const a = await createUser();
    await a.client.from('profiles').update({ student_domain: 'fake.edu' } as never).eq('id', a.id);
    const row = await admin().from('profiles').select('student_domain').eq('id', a.id).single();
    expect(row.data?.student_domain).toBeNull();
  });
  it('lets anyone read companies and tags', async () => {
    const a = await createUser();
    const c = await a.client.from('companies').select('domain');
    expect(c.data?.map(x => x.domain)).toContain('acme.test');
  });
  it('does not expose email_verifications or stripe_events to users', async () => {
    const a = await createUser();
    expect((await a.client.from('email_verifications').select('*')).data).toEqual([]);
    expect((await a.client.from('stripe_events').select('*')).data).toEqual([]);
  });
});
```
Run `npm run test:int` → PASS.

- [ ] **Step 8:** typecheck/lint/unit green. Commit & push: `feat(db): core schema, RLS, seed data`.

---

### Task 3: Supabase clients, auth flow, app shell, mode toggle

**Files:**
- Create: `src/lib/supabase/browser.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`, `src/proxy.ts`, `src/server/auth.ts`, `src/app/auth/signup/page.tsx`, `src/app/auth/signup/actions.ts`, `src/app/auth/login/page.tsx`, `src/app/auth/login/actions.ts`, `src/app/auth/check-email/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/auth/logout/route.ts`, `src/components/AppHeader.tsx`, `src/components/ModeToggle.tsx`, `src/app/actions/mode.ts`, `src/app/applicant/page.tsx` (placeholder dashboard heading "Applicant Dashboard"), `src/app/reviewer/page.tsx` (placeholder heading "Reviewer Dashboard"), `tests/e2e/helpers/mailbox.ts`, `tests/e2e/helpers/users.ts`, `tests/e2e/auth.spec.ts`

**Interfaces:**
- Produces:
  - `createBrowserSupabase()` (browser.ts) — `createBrowserClient<Database>(url, anon)`.
  - `createServerSupabase()` (server.ts) — async, uses `cookies()` from `next/headers` with `@supabase/ssr` `createServerClient`.
  - `adminSupabase()` (admin.ts, `import 'server-only'`) — service-role client, `persistSession:false`.
  - `requireUser()` (server/auth.ts) → `Promise<{ id: string; email: string; profile: ProfileRow }>`; redirects to `/auth/login` if no session. `getUser()` → same or `null`.
  - `requireReviewer()` → `{ user, reviewer: ReviewerProfileRow }`; redirects to `/reviewer/verify` if no reviewer profile.
  - Server action `setMode(mode: 'applicant'|'reviewer')` (app/actions/mode.ts): updates `profiles.active_mode`; redirects to `/applicant` or `/reviewer` (reviewer page itself handles verification redirect).
  - E2E helpers: `mailbox.ts` → `waitForEmail(to: string, opts?: { subjectIncludes?: string; timeoutMs?: number }) → Promise<{ subject: string; text: string; html: string }>`, `extractLink(html, pathIncludes)`, `extractOtp(text) → string` (first 6-digit run). `users.ts` → `signUpAndConfirm(page, { fullName, email, password })` (fills signup form, waits for confirmation email, visits link, ends logged in on `/applicant`), `login(page, email, password)`.

- [ ] **Step 1: Clients.** Follow the `@supabase/ssr` 0.12 Next.js App Router pattern (getAll/setAll cookie methods). `src/proxy.ts` refreshes the session on every request (matcher excludes `_next/static`, `_next/image`, `favicon.ico`, `pdf.worker.min.mjs`, and `api/stripe/webhook`, `api/verify/inbound`, `api/cron/sla`) and redirects unauthenticated requests for `/applicant/*`, `/reviewer/*`, `/connections/*` to `/auth/login?next=<path>`.

- [ ] **Step 2: Sign-up.** Form fields (labels exactly): `Full name`, `Email`, `Password` (min 8), button `Create account`. Server action validates with zod, calls `supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: `${appUrl()}/auth/callback?next=/applicant` } })`, redirects to `/auth/check-email`. Errors render inline in a `role="alert"` element. **Any email domain is allowed.**

- [ ] **Step 3: Callback route** handles both `?code=` (`exchangeCodeForSession`) and `?token_hash=&type=` (`verifyOtp`), then redirects to `next` (default `/applicant`). Login form: `Email`, `Password`, button `Log in`, link to sign up. Logout route: POST signs out, redirects to `/`.

- [ ] **Step 4: App shell.** `AppHeader` (server component) shown on all authenticated pages via `src/app/(app)` route group **or** by including it in each section layout (`src/app/applicant/layout.tsx`, `src/app/reviewer/layout.tsx`, `src/app/connections/layout.tsx`). Contents: logo "CampusCue" linking to the active mode home; `ModeToggle` (client) rendering a two-segment switch with buttons `Applicant Mode` and `Reviewer Mode` (`data-testid="mode-toggle"`, `aria-pressed` on the active one) calling `setMode`; nav links per mode (Applicant: `My Resumes`, `New Review`, `Active Reviews`; Reviewer: `Queue`, `Tags`, `Payouts`); `Connections` link; Verified Student badge (`data-testid="student-badge"`, text `Verified Student · <domain>`) when `student_verified_at` set; `Log out` button.

- [ ] **Step 5: Mailbox helper.** Implement against the mail catcher identified in Task 2 Step 2. Mailpit: `GET http://127.0.0.1:54324/api/v1/search?query=to:"<email>"` then `GET /api/v1/message/<ID>` (fields `Subject`, `Text`, `HTML`). Inbucket: `GET /api/v1/mailbox/<local-part>` then `/api/v1/mailbox/<local-part>/<id>` (fields `subject`, `body.text`, `body.html`). Poll every 500 ms until timeout (default 20 s), newest message first, filter by `subjectIncludes`. Decode HTML entities (`&amp;`) in extracted links.

- [ ] **Step 6: E2E `tests/e2e/auth.spec.ts`:**
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
test('sign up with any email, confirm, toggle modes, log out', async ({ page }) => {
  const email = `alex.${Date.now()}@gmail.com`;
  await signUpAndConfirm(page, { fullName: 'Alex Kim', email, password: 'password123' });
  await expect(page).toHaveURL(/\/applicant/);
  await expect(page.getByRole('heading', { name: 'Applicant Dashboard' })).toBeVisible();
  await expect(page.getByTestId('student-badge')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reviewer Mode' }).click();
  await expect(page).toHaveURL(/\/reviewer/);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('http://localhost:3100/');
});
test('unauthenticated users are sent to login', async ({ page }) => {
  await page.goto('/applicant');
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fapplicant/);
});
```
(At this point `/reviewer` just shows the placeholder; Task 5 adds the verification redirect and updates this assertion to `/reviewer\/verify/`.)

- [ ] **Step 7:** All checks green. Commit & push: `feat(auth): signup/login with email confirmation, app shell, mode toggle`.

---

## Phase 2 — Verification engine

### Task 4: Hashing, mailer, verification service (OTP + inbound)

**Files:**
- Create: `src/server/hashing.ts`, `src/server/mailer.ts`, `src/server/verification.ts`, `src/app/api/verify/inbound/route.ts`, `scripts/simulate-inbound.ts`, `tests/unit/hashing.test.ts`, `tests/unit/verification-domain.test.ts`, `tests/integration/verification.test.ts`

**Interfaces:**
- Consumes: `adminSupabase()`, `Result/ok/err`, `env`.
- Produces:
```ts
// hashing.ts
export function sha256Hex(input: string): string;
export function hashEmail(email: string): string;   // sha256Hex(hashPepper() + email.trim().toLowerCase())
export function hashCode(code: string): string;     // sha256Hex(hashPepper() + 'code:' + code)
export function generateOtp(): string;              // 6 digits, crypto.randomInt, zero-padded
export function generateToken(bytes = 16): string;  // hex
// mailer.ts
export async function sendMail(msg: { to: string; subject: string; text: string; html?: string }): Promise<void>; // nodemailer SMTP from env.smtp()
// verification.ts
export type Purpose = 'student' | 'work';
export function emailDomain(email: string): string | null;            // lowercased part after last '@', null if invalid
export function isStudentDomain(domain: string): boolean;             // endsWith('.edu')
export async function resolveCompanyForDomain(domain: string): Promise<{ id: string; name: string; domain: string } | null>; // exact match or subdomain (eng.meta.com → meta.com)
export async function startOtp(userId: string, purpose: Purpose, email: string, now?: Date): Promise<Result<{ verificationId: string }>>;
export async function confirmOtp(userId: string, verificationId: string, code: string, now?: Date): Promise<Result<{ purpose: Purpose; domain: string }>>;
export async function startInbound(userId: string, purpose: Purpose, now?: Date): Promise<Result<{ verificationId: string; alias: string }>>;
export type InboundEmail = { From: string; To: string; Subject?: string; Headers?: { Name: string; Value: string }[]; SpfPass?: boolean; DkimPass?: boolean };
export async function handleInbound(payload: InboundEmail, now?: Date): Promise<Result<{ userId: string; purpose: Purpose; domain: string }>>;
export async function completeVerification(userId: string, purpose: Purpose, emailHash: string, domain: string): Promise<Result<{ purpose: Purpose; domain: string }>>;
```
- Error codes: `invalid_email`, `not_student_domain`, `unknown_company`, `already_verified_elsewhere`, `bad_code`, `expired`, `locked`, `not_found`, `auth_failed`.

**Behavior details:**
- `startOtp`: validate domain per purpose (student → `.edu`; work → `resolveCompanyForDomain`), reject if `hashEmail(email)` already belongs to **another** user (`profiles.student_email_hash` for student; `reviewer_profiles.work_email_hash` for work) with `already_verified_elsewhere`. Insert `email_verifications` row `{method:'otp', domain, email_hash: hashEmail(email), code_hash: hashCode(otp), expires_at: now+10min}`. Send mail subject `Your CampusCue verification code`, text containing the code. Never log or persist the raw email.
- `confirmOtp`: row must belong to user, not consumed; if `attempts >= 5` → `locked`; if expired → `expired`; compare `hashCode(code)`; on mismatch increment attempts → `bad_code`; on match set `consumed_at` and call `completeVerification`.
- `startInbound`: token = `generateToken(8)`; alias = `verify+<token>@<inboundDomain()>`; row `{method:'inbound', inbound_token, expires_at: now+24h}`.
- `handleInbound`: parse token from any `To` address matching `verify+<token>@`; require `SpfPass !== false && DkimPass !== false`, else `auth_failed`; parse sender from `From` (supports `Name <a@b>`); validate domain per purpose; duplicate-hash check; consume row; `completeVerification`.
- `completeVerification`: student → update profile `student_verified_at=now, student_domain, student_email_hash`. work → upsert `reviewer_profiles` `{user_id, company_id, work_email_hash, alias}` where alias = `Reviewer #` + 4 uppercase hex chars (retry on unique conflict); if a reviewer profile exists, update company + hash.
- Inbound route: `POST /api/verify/inbound`, requires header `X-Inbound-Secret: <INBOUND_SECRET>` (401 otherwise), JSON body `InboundEmail`, returns `{ ok: true }` or `{ ok:false, error }` with 400.
- `scripts/simulate-inbound.ts <alias> <from-email>` posts to `${APP_URL}/api/verify/inbound` with the secret.

- [ ] **Step 1: Unit tests first.** `tests/unit/hashing.test.ts`:
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { hashEmail, hashCode, generateOtp } from '@/server/hashing';
beforeEach(() => { process.env.HASH_PEPPER = 'pepper'; });
describe('hashing', () => {
  it('normalizes case and whitespace', () => expect(hashEmail('  Jo@Meta.com ')).toBe(hashEmail('jo@meta.com')));
  it('is a 64-char hex digest and not the raw email', () => {
    const h = hashEmail('jo@meta.com'); expect(h).toMatch(/^[0-9a-f]{64}$/); expect(h).not.toContain('meta');
  });
  it('depends on the pepper', () => { const a = hashEmail('x@y.com'); process.env.HASH_PEPPER = 'other'; expect(hashEmail('x@y.com')).not.toBe(a); });
  it('separates code and email namespaces', () => expect(hashCode('123456')).not.toBe(hashEmail('123456')));
  it('generates 6-digit otps', () => { for (let i = 0; i < 50; i++) expect(generateOtp()).toMatch(/^\d{6}$/); });
});
```
`tests/unit/verification-domain.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { emailDomain, isStudentDomain } from '@/server/verification';
describe('domains', () => {
  it('extracts lowercase domain', () => expect(emailDomain('A@Sub.StateU.EDU')).toBe('sub.stateu.edu'));
  it('rejects junk', () => { expect(emailDomain('nope')).toBeNull(); expect(emailDomain('a@')).toBeNull(); });
  it('detects .edu', () => { expect(isStudentDomain('stateu.edu')).toBe(true); expect(isStudentDomain('edu.com')).toBe(false); });
});
```
Run → FAIL; implement `hashing.ts` and the pure parts of `verification.ts` → PASS. (`verification.ts` must not create Supabase clients at import time.)

- [ ] **Step 2: Integration tests `tests/integration/verification.test.ts`** (send mail to the local catcher; read the code back with a small fetch helper reusing the logic from `tests/e2e/helpers/mailbox.ts` — import it directly):
```ts
import { describe, it, expect } from 'vitest';
import { createUser, admin } from './helpers';
import { startOtp, confirmOtp, startInbound, handleInbound } from '@/server/verification';
import { waitForEmail, extractOtp } from '../e2e/helpers/mailbox';

describe('verification', () => {
  it('verifies a work email via OTP and creates a reviewer profile without storing the email', async () => {
    const u = await createUser();
    const email = `rev.${Date.now()}@acme.test`;
    const s = await startOtp(u.id, 'work', email); expect(s.ok).toBe(true);
    const code = extractOtp((await waitForEmail(email)).text);
    const c = await confirmOtp(u.id, (s as any).data.verificationId, code);
    expect(c).toEqual({ ok: true, data: { purpose: 'work', domain: 'acme.test' } });
    const rp = await admin().from('reviewer_profiles').select('*').eq('user_id', u.id).single();
    expect(rp.data?.alias).toMatch(/^Reviewer #[0-9A-F]{4}$/);
    expect(JSON.stringify(rp.data)).not.toContain(email);
    const ev = await admin().from('email_verifications').select('*').eq('user_id', u.id);
    expect(JSON.stringify(ev.data)).not.toContain(email);
  });
  it('rejects unknown company domains and non-.edu student emails', async () => {
    const u = await createUser();
    expect((await startOtp(u.id, 'work', 'a@unknown-co.com')).ok).toBe(false);
    expect((await startOtp(u.id, 'student', 'a@gmail.com'))).toMatchObject({ ok: false, error: { code: 'not_student_domain' } });
  });
  it('locks after 5 bad codes and rejects expired codes', async () => {
    const u = await createUser();
    const s: any = await startOtp(u.id, 'student', `s.${Date.now()}@stateu.edu`);
    for (let i = 0; i < 5; i++) await confirmOtp(u.id, s.data.verificationId, '000000');
    expect(await confirmOtp(u.id, s.data.verificationId, '000000')).toMatchObject({ ok: false, error: { code: 'locked' } });
    const s2: any = await startOtp(u.id, 'student', `t.${Date.now()}@stateu.edu`);
    const later = new Date(Date.now() + 11 * 60_000);
    expect(await confirmOtp(u.id, s2.data.verificationId, '123456', later)).toMatchObject({ ok: false, error: { code: 'expired' } });
  });
  it('sets the student badge and blocks reuse by another account', async () => {
    const a = await createUser(); const b = await createUser();
    const email = `stud.${Date.now()}@stateu.edu`;
    const s: any = await startOtp(a.id, 'student', email);
    await confirmOtp(a.id, s.data.verificationId, extractOtp((await waitForEmail(email)).text));
    const p = await admin().from('profiles').select('student_domain, student_verified_at').eq('id', a.id).single();
    expect(p.data?.student_domain).toBe('stateu.edu');
    expect(await startOtp(b.id, 'student', email)).toMatchObject({ ok: false, error: { code: 'already_verified_elsewhere' } });
  });
  it('verifies via inbound email and rejects failed SPF/DKIM', async () => {
    const u = await createUser();
    const s: any = await startInbound(u.id, 'work');
    expect(await handleInbound({ From: 'x@acme.test', To: s.data.alias, DkimPass: false })).toMatchObject({ ok: false, error: { code: 'auth_failed' } });
    const r = await handleInbound({ From: `Jane <jane.${Date.now()}@acme.test>`, To: s.data.alias, SpfPass: true, DkimPass: true });
    expect(r).toMatchObject({ ok: true, data: { userId: u.id, purpose: 'work', domain: 'acme.test' } });
  });
});
```
Run → FAIL; implement `mailer.ts`, `verification.ts`, inbound route, simulate script → PASS.

- [ ] **Step 3:** All checks green. Commit & push: `feat(verify): OTP + inbound email verification with hashed emails`.

---

### Task 5: Verification UIs, student badge, reviewer tags console

**Files:**
- Create: `src/app/applicant/verify-student/page.tsx`, `src/app/reviewer/verify/page.tsx`, `src/components/VerifyEmailForm.tsx`, `src/app/actions/verification.ts`, `src/app/reviewer/tags/page.tsx`, `src/components/TagPicker.tsx`, `src/app/actions/reviewer.ts`, `src/server/reviewer.ts`, `tests/e2e/verification.spec.ts`
- Modify: `src/app/reviewer/page.tsx` (use `requireReviewer()`), `src/app/applicant/page.tsx` (show "Get Verified Student badge" link when unverified), `tests/e2e/auth.spec.ts` (reviewer toggle now lands on `/reviewer/verify`)

**Interfaces:**
- Consumes: `startOtp`, `confirmOtp`, `startInbound` (Task 4), `requireUser`, `requireReviewer`.
- Produces: server actions `requestOtpAction(purpose, email)`, `confirmOtpAction(verificationId, code)`, `startInboundAction(purpose)`; `setReviewerTags(tagIds: string[])` (server/reviewer.ts; replaces the set; requires ≥1 role tag; validates ids exist); `setReviewerSettings({ autoAccept?: boolean; status?: 'active'|'vacation' })`.

- [ ] **Step 1: `VerifyEmailForm`** (client) props `{ purpose: 'student'|'work' }`. Two tabs: `Email me a code` (Method A) and `I'll send an email` (Method B). Method A: input labeled `Student email` or `Work email`, button `Send code`; then input `6-digit code`, button `Verify`. Method B: button `Generate verification address` → shows alias in `data-testid="inbound-alias"` with instructions "Send any email to this address from your work/student account within 24 hours", plus `Check status` button that reloads. Show errors in `role="alert"` with friendly copy for each error code. Privacy note: "We never store your email address — only a one-way hash and the domain."
- [ ] **Step 2: Pages.** `/applicant/verify-student` → heading `Verify your student email`; on success redirect to `/applicant?verified=student` and the header shows the badge. `/reviewer/verify` → heading `Verify your work email`; copy explaining Reviewer Mode requires a verified company email; on success redirect to `/reviewer/tags?welcome=1`. `/reviewer` uses `requireReviewer()` and, if the reviewer has no role tags, redirects to `/reviewer/tags`.
- [ ] **Step 3: Tags console** `/reviewer/tags`: heading `Your expertise tags`; shows verified company (`data-testid="reviewer-company"`) and alias; two checkbox groups `Industries` and `Roles` (each checkbox labeled with the tag label); `Save tags` button; inline error if no role selected ("Pick at least one role tag"). On save redirect to `/reviewer`.
- [ ] **Step 4: E2E `tests/e2e/verification.spec.ts`:**
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { waitForEmail, extractOtp } from './helpers/mailbox';

test('student badge via OTP', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Sam Student', email: `sam.${Date.now()}@gmail.com`, password: 'password123' });
  await page.getByRole('link', { name: /Verified Student badge/ }).click();
  const edu = `sam.${Date.now()}@stateu.edu`;
  await page.getByLabel('Student email').fill(edu);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(edu)).text));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByTestId('student-badge')).toContainText('stateu.edu');
});

test('reviewer verification, tags, then queue', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Riley Reviewer', email: `riley.${Date.now()}@gmail.com`, password: 'password123' });
  await page.getByRole('button', { name: 'Reviewer Mode' }).click();
  await expect(page).toHaveURL(/\/reviewer\/verify/);
  const work = `riley.${Date.now()}@acme.test`;
  await page.getByLabel('Work email').fill(work);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(work)).text));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page).toHaveURL(/\/reviewer\/tags/);
  await expect(page.getByTestId('reviewer-company')).toContainText('Acme Corp');
  await page.getByRole('button', { name: 'Save tags' }).click();
  await expect(page.getByRole('alert')).toContainText('Pick at least one role tag');
  await page.getByLabel('Tech/Software').check();
  await page.getByLabel('Backend SWE').check();
  await page.getByRole('button', { name: 'Save tags' }).click();
  await expect(page.getByRole('heading', { name: 'Reviewer Dashboard' })).toBeVisible();
});
```
- [ ] **Step 5:** All checks green (including updated `auth.spec.ts`). Commit & push: `feat(verify): student badge + reviewer verification UI and tags console`.

---
## Phase 3 — Redaction pipeline

### Task 6: PII detector (pure)

**Files:**
- Create: `src/lib/redaction/types.ts` (exact types from Shared Interfaces), `src/lib/redaction/pii-detect.ts`
- Test: `tests/unit/pii-detect.test.ts`

**Interfaces:**
- Produces: `detectPii(items: TextItem[], pages: PageInfo[], opts?: { fullName?: string }): RedactionBox[]`; also exported `PAD = 2`.

**Algorithm (implement exactly):**
1. Group items into lines per page: sort by page, then y desc, then x; an item joins the current line if same page and `|y - line.y| < 2`. Line text = items' `str` joined with a single space; keep a map of `[start, end)` char ranges → item.
2. Run each rule's **global** regex on each line's text. For every match, for every item whose char range overlaps `[m.start, m.end)`, emit a box covering the overlapping fraction of that item: `x = item.x + item.w * (ovStart/len)`, `w = item.w * ((ovEnd-ovStart)/len)` where offsets are relative to the item's own string (`len = item.str.length || 1`); `y = item.y - 0.25*item.h`, `h = item.h * 1.3`.
3. Rules (reason → regex, all `gi` unless stated):
   - `email`: `/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi`
   - `phone`: `/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g`
   - `linkedin`: `/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s|,;]*/gi`
   - `github`: `/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,;]*/gi`
   - `url`: `/\b(?:https?:\/\/|www\.)[^\s|,;]+|\b[a-z0-9-]+\.(?:dev|io|me|site|xyz|app|page|tech|codes)\b(?:\/[^\s|,;]*)?/gi`
   - `address`: `/\b\d{1,6}\s+(?:[A-Za-z0-9.]+\s){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl|Terrace|Circle|Parkway|Pkwy)\b\.?(?:,?\s*(?:Apt|Unit|Suite|#)\s*\w+)?/gi`
   - `address` (city/state/zip): `/\b[A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+){0,3},\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/g`
   - `address` (city/state, **page 1 header only** — line y ≥ 80% of page height): `/\b[A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+){0,3},\s*[A-Z]{2}\b/g`
   - `name`: for each token of `opts.fullName` with length ≥ 2, `new RegExp(`\\b${escapeRegex(token)}\\b`, 'gi')`.
4. Header heuristic (`name`): on page 1, consider items with `y + h ≥ 0.85 * pageHeight`; let `maxFs` = their max fontSize and `median` = median fontSize of all page-1 items; if `maxFs ≥ 1.3 * median`, emit a whole-item box for every header item whose fontSize = maxFs.
5. Pad every box by `PAD` on all sides, clamp to `[0, width] × [0, height]`, drop boxes with `w ≤ 0`. Deduplicate boxes on the same page whose rects overlap ≥ 90% (keep the first reason found in rule order above).

- [ ] **Step 1: Write failing tests `tests/unit/pii-detect.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { detectPii } from '@/lib/redaction/pii-detect';
import type { TextItem, PageInfo } from '@/lib/redaction/types';

const page: PageInfo = { page: 1, width: 612, height: 792 };
const item = (str: string, x: number, y: number, fontSize = 10, p = 1): TextItem =>
  ({ page: p, str, x, y, w: str.length * fontSize * 0.5, h: fontSize, fontSize });
const reasons = (boxes: { reason: string }[]) => boxes.map(b => b.reason).sort();

describe('detectPii', () => {
  it('finds email, phone, linkedin, github in a contact line', () => {
    const items = [item('jordan.rivera@stateu.edu | (555) 123-4567 | linkedin.com/in/jordanr | github.com/jr', 72, 700)];
    expect(reasons(detectPii(items, [page]))).toEqual(['email', 'github', 'linkedin', 'phone']);
  });
  it('boxes only the matching slice of an item', () => {
    const it1 = item('Email: a@b.com', 100, 600);
    const [box] = detectPii([it1], [page]);
    expect(box.x).toBeGreaterThan(100 + it1.w * (7 / 14) - 3);
    expect(box.w).toBeLessThan(it1.w * (7 / 14) + 5);
  });
  it('finds addresses split across items on one line', () => {
    const items = [item('123 Maple', 72, 650), item('Street, Springfield, IL 62704', 130, 650)];
    const r = detectPii(items, [page]);
    expect(r.filter(b => b.reason === 'address').length).toBeGreaterThanOrEqual(2);
  });
  it('redacts the profile name anywhere, case-insensitive', () => {
    const items = [item('Led a team with JORDAN on data pipelines', 72, 400)];
    expect(reasons(detectPii(items, [page], { fullName: 'Jordan Rivera' }))).toEqual(['name']);
  });
  it('redacts the large header line even without a profile name', () => {
    const items = [item('Casey Q. Morgan', 72, 740, 22), item('Experience', 72, 600, 12), item('Built APIs', 72, 580, 10), item('Shipped things', 72, 560, 10)];
    expect(detectPii(items, [page]).some(b => b.reason === 'name')).toBe(true);
  });
  it('does not flag ordinary resume content', () => {
    const items = [item('Software Engineer Intern, Capital One — Summer 2025', 72, 500), item('Improved latency by 35% across 12 services', 72, 480), item('Python, Go, PostgreSQL, Kubernetes', 72, 460)];
    expect(detectPii(items, [page])).toEqual([]);
  });
  it('flags city/state only in the page-1 header', () => {
    expect(detectPii([item('Austin, TX', 72, 720)], [page]).map(b => b.reason)).toEqual(['address']);
    expect(detectPii([item('Austin, TX', 72, 300)], [page])).toEqual([]);
  });
  it('pads and clamps boxes to the page', () => {
    const [b] = detectPii([item('x@y.io', 0, 1)], [page]);
    expect(b.x).toBe(0); expect(b.y).toBe(0);
  });
});
```
- [ ] **Step 2:** `npm run test:unit -- pii-detect` → FAIL.
- [ ] **Step 3:** Implement `pii-detect.ts` per the algorithm.
- [ ] **Step 4:** → PASS. Typecheck/lint.
- [ ] **Step 5:** Commit & push: `feat(redaction): client-side PII detector`.

---

### Task 7: Redacted PDF builder + server-side PDF inspector

**Files:**
- Create: `src/lib/redaction/burn.ts`, `src/server/pdf-inspect.ts`, `scripts/make-fixture-resume.ts`, `tests/fixtures/resume.pdf`, `tests/fixtures/resume-6pages.pdf`, `tests/fixtures/not-a-pdf.pdf` (plain text file with .pdf extension)
- Test: `tests/unit/burn.test.ts`, `tests/unit/pdf-inspect.test.ts`

**Interfaces:**
```ts
// burn.ts (isomorphic, pdf-lib only)
export type RasterPage = { jpeg: Uint8Array; width: number; height: number }; // width/height in PDF points
export async function buildRedactedPdf(pages: RasterPage[]): Promise<Uint8Array>;
// pdf-inspect.ts (server; uses 'pdfjs-dist/legacy/build/pdf.mjs')
export type PdfInspection = { pageCount: number; textChars: number; metadata: Record<string, string>; annotationCount: number };
export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspection>;
export function assertRedacted(i: PdfInspection): Result<void>; // codes: too_many_pages, has_text, has_metadata, has_annotations
export const METADATA_KEYS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'] as const;
```
- `buildRedactedPdf`: `PDFDocument.create({ updateMetadata: false })`; for each page `embedJpg(jpeg)`, `addPage([width, height])`, `drawImage(img, {x:0,y:0,width,height})`; `save({ useObjectStreams: true })`. Do not set any Info fields.
- `inspectPdf`: `getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: false, disableFontFace: true })`; sum `getTextContent()` item `str.trim().length` over pages; `getMetadata().info` restricted to `METADATA_KEYS` with non-empty string values; sum `getAnnotations()` lengths. Throws on unparseable/encrypted input (caller maps to error `invalid_pdf`).
- `assertRedacted`: pageCount > 5 → `too_many_pages`; textChars > 0 → `has_text`; any metadata → `has_metadata`; annotations > 0 → `has_annotations`.

- [ ] **Step 1: Fixture script** `scripts/make-fixture-resume.ts` (run with `npx tsx`) uses pdf-lib Helvetica to write `tests/fixtures/resume.pdf` (Letter size, 1 page): line 1 at y=740 size 22 `Jordan Rivera`; line 2 at y=716 size 10 `jordan.rivera@stateu.edu | (555) 123-4567 | linkedin.com/in/jordanrivera | github.com/jrivera`; line 3 at y=702 size 10 `123 Maple Street, Springfield, IL 62704`; then headings/bullets: `EXPERIENCE`, `Software Engineer Intern, Capital One (Summer 2025)`, `- Built a Go service handling 2M requests/day`, `- Cut p99 latency 35% by adding Redis caching`, `EDUCATION`, `State University, B.S. Computer Science, 2027`, `SKILLS`, `Python, Go, TypeScript, PostgreSQL, Kubernetes`; set Title "Jordan Rivera Resume" and Author "Jordan Rivera" (so the inspector has metadata to catch). Also writes `resume-6pages.pdf` (6 pages, any text) and `not-a-pdf.pdf` (text "hello"). Commit the generated fixtures.
- [ ] **Step 2: Failing tests.** `tests/unit/pdf-inspect.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { inspectPdf, assertRedacted } from '@/server/pdf-inspect';
describe('inspectPdf', () => {
  it('detects text and metadata in the original fixture', async () => {
    const i = await inspectPdf(new Uint8Array(readFileSync('tests/fixtures/resume.pdf')));
    expect(i.pageCount).toBe(1); expect(i.textChars).toBeGreaterThan(50);
    expect(i.metadata.Author).toBe('Jordan Rivera');
    expect(assertRedacted(i)).toMatchObject({ ok: false, error: { code: 'has_text' } });
  });
  it('rejects >5 pages', async () => {
    const i = await inspectPdf(new Uint8Array(readFileSync('tests/fixtures/resume-6pages.pdf')));
    expect(assertRedacted(i)).toMatchObject({ ok: false, error: { code: 'too_many_pages' } });
  });
  it('throws on non-PDF input', async () => {
    await expect(inspectPdf(new Uint8Array(readFileSync('tests/fixtures/not-a-pdf.pdf')))).rejects.toThrow();
  });
});
```
`tests/unit/burn.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildRedactedPdf } from '@/lib/redaction/burn';
import { inspectPdf, assertRedacted } from '@/server/pdf-inspect';
// 1x1 white JPEG
const JPEG = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64'));
describe('buildRedactedPdf', () => {
  it('produces image-only pages with no text and no metadata', async () => {
    const bytes = await buildRedactedPdf([{ jpeg: JPEG, width: 612, height: 792 }, { jpeg: JPEG, width: 612, height: 792 }]);
    const i = await inspectPdf(bytes);
    expect(i.pageCount).toBe(2);
    expect(assertRedacted(i)).toEqual({ ok: true, data: undefined });
  });
});
```
(If that JPEG literal fails to decode in pdf-lib, generate a valid tiny JPEG once and inline it — the test intent is "image-only, no text, no metadata".)
- [ ] **Step 3:** FAIL → implement → PASS.
- [ ] **Step 4:** Commit & push: `feat(redaction): image-only redacted PDF builder and server inspector`.

---

### Task 8: Redaction Studio UI, resume upload/storage, resumes list

**Files:**
- Create: `src/lib/redaction/pdfjs-client.ts`, `src/lib/redaction/rasterize.ts`, `src/components/RedactionStudio.tsx`, `src/server/resumes.ts`, `src/app/api/resumes/route.ts`, `src/app/api/resumes/[id]/url/route.ts`, `src/app/applicant/resumes/page.tsx`, `src/app/applicant/resumes/new/page.tsx`
- Test: `tests/integration/resumes.test.ts`, `tests/e2e/redaction.spec.ts`

**Interfaces:**
```ts
// pdfjs-client.ts (browser only; dynamic import('pdfjs-dist'); GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs')
export async function loadPdf(data: ArrayBuffer): Promise<PDFDocumentProxy>; // throws Error with .code 'encrypted' | 'invalid'
export async function extractTextItems(doc: PDFDocumentProxy): Promise<{ items: TextItem[]; pages: PageInfo[] }>;
//   x = transform[4], y = transform[5], fontSize = Math.hypot(transform[2], transform[3]) || Math.hypot(transform[0], transform[1]), h = fontSize, w = item.width
export async function renderPage(doc: PDFDocumentProxy, pageNo: number, canvas: HTMLCanvasElement, scale: number): Promise<{ width: number; height: number }>;
// rasterize.ts (browser)
export async function rasterizeAndBurn(doc: PDFDocumentProxy, boxes: RedactionBox[], scale?: number /*2*/): Promise<Uint8Array>;
//   per page: render to offscreen canvas at scale, fill black rects at (x*scale, (pageH - y - h)*scale, w*scale, h*scale), canvas.toBlob('image/jpeg', 0.85) → buildRedactedPdf
// server/resumes.ts
export async function saveRedactedResume(userId: string, bytes: Uint8Array, label: string): Promise<Result<{ id: string }>>; // inspect + assertRedacted + size ≤ 10MB + upload `${userId}/${uuid}.pdf` + insert row; codes: too_large, invalid_pdf, has_text, has_metadata, too_many_pages, has_annotations
export async function getResumeSignedUrl(userId: string, resumeId: string): Promise<Result<{ url: string }>>; // owner OR reviewer of a ticket using this resume with status in (claimed, submitted, completed); 300s signed URL; code forbidden
export async function listResumes(userId: string): Promise<{ id: string; label: string; pageCount: number; createdAt: string }[]>;
```
- `POST /api/resumes` (multipart: `file`, `label`): 401 if no user; returns `{ ok, data|error }` JSON with 400 on failure. `GET /api/resumes/[id]/url` → `{ url }` or 403.
- `RedactionStudio` props: `{ fullName: string; returnTo?: string }`. UI:
  - File input labeled `Resume PDF` (accept `application/pdf`). Client checks: type/extension → "Please choose a PDF file"; size > 10 MB → "PDF must be 10 MB or smaller"; pages > 5 → "Resumes must be 5 pages or fewer"; encrypted → "This PDF is password-protected. Remove the password and try again."; unparseable → "We couldn't read this PDF." All in `role="alert"`.
  - After load: run `detectPii(items, pages, { fullName })`, render each page canvas at scale 1.5 inside `data-testid="redaction-page-{n}"` with absolutely-positioned overlays `data-testid="redaction-box"` + `data-reason`, each with a `button` `aria-label="Remove box"`.
  - `Add blackout box` toggle → drag on a page to create a `manual` box.
  - Summary `data-testid="redaction-count"` → `{n} items redacted`.
  - Input `Resume label` (default "Resume"). Button `Confirm & upload redacted copy` → `rasterizeAndBurn` → POST → on success `router.push(returnTo ?? '/applicant/resumes')`.
  - Copy: "Your original file never leaves this browser. Only the blacked-out copy is uploaded."
- `/applicant/resumes/new` server page passes `profile.full_name` and `returnTo` search param (only allow values starting with `/applicant/`).
- `/applicant/resumes` lists resumes (`data-testid="resume-row"`), `View redacted copy` link (fetches signed URL then opens), `Upload new resume` link.

- [ ] **Step 1: Integration test `tests/integration/resumes.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createUser, admin } from './helpers';
import { saveRedactedResume, getResumeSignedUrl } from '@/server/resumes';
import { buildRedactedPdf } from '@/lib/redaction/burn';
import { JPEG_1PX } from '../unit/fixtures'; // move the JPEG constant from burn.test.ts into tests/unit/fixtures.ts and import it there too

describe('resumes', () => {
  it('stores a redacted PDF and only the owner can get a URL', async () => {
    const a = await createUser(); const b = await createUser();
    const bytes = await buildRedactedPdf([{ jpeg: JPEG_1PX, width: 612, height: 792 }]);
    const r = await saveRedactedResume(a.id, bytes, 'SWE'); expect(r.ok).toBe(true);
    const id = (r as any).data.id;
    expect((await getResumeSignedUrl(a.id, id)).ok).toBe(true);
    expect(await getResumeSignedUrl(b.id, id)).toMatchObject({ ok: false, error: { code: 'forbidden' } });
    const rows = await b.client.from('resumes').select('*'); expect(rows.data).toEqual([]);
  });
  it('rejects unredacted PDFs', async () => {
    const a = await createUser();
    const r = await saveRedactedResume(a.id, new Uint8Array(readFileSync('tests/fixtures/resume.pdf')), 'x');
    expect(r).toMatchObject({ ok: false, error: { code: 'has_text' } });
    const files = await admin().storage.from('resumes').list(a.id); expect(files.data ?? []).toEqual([]);
  });
});
```
FAIL → implement `server/resumes.ts` → PASS.
- [ ] **Step 2: Build the UI pieces and routes** listed above.
- [ ] **Step 3: E2E `tests/e2e/redaction.spec.ts`:**
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { inspectPdf } from '../../src/server/pdf-inspect';

test('auto-redacts the fixture, uploads image-only copy', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `jordan.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await expect(page.getByTestId('redaction-page-1')).toBeVisible();
  const reasons = await page.getByTestId('redaction-box').evaluateAll(els => els.map(e => e.getAttribute('data-reason')));
  for (const r of ['name', 'email', 'phone', 'linkedin', 'github', 'address']) expect(reasons).toContain(r);
  await page.getByLabel('Resume label').fill('SWE Resume');
  await page.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await expect(page).toHaveURL(/\/applicant\/resumes$/);
  await expect(page.getByTestId('resume-row')).toHaveCount(1);
  const id = await page.getByTestId('resume-row').first().getAttribute('data-resume-id');
  const { url } = await (await page.request.get(`/api/resumes/${id}/url`)).json();
  const pdf = new Uint8Array(await (await page.request.get(url)).body());
  const info = await inspectPdf(pdf);
  expect(info.textChars).toBe(0);
  expect(Object.keys(info.metadata)).toEqual([]);
});

test('rejects non-PDF and >5 pages', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Pat Lee', email: `pat.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/not-a-pdf.pdf');
  await expect(page.getByRole('alert')).toContainText(/couldn't read this PDF|choose a PDF/);
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume-6pages.pdf');
  await expect(page.getByRole('alert')).toContainText('5 pages or fewer');
});
```
(`resume-row` elements carry `data-resume-id`.)
- [ ] **Step 4:** All checks green. Commit & push: `feat(redaction): Redaction Studio, redacted upload, resumes list`.

---

## Phase 4 — Pricing, SLA rules, matching

### Task 9: Pricing, SLA and match-score modules (pure)

**Files:**
- Create: `src/lib/pricing.ts`, `src/lib/sla.ts`, `src/lib/match-score.ts`
- Test: `tests/unit/pricing.test.ts`, `tests/unit/sla.test.ts`, `tests/unit/match-score.test.ts`

**Interfaces:**
```ts
// pricing.ts — see Shared Interfaces. Item table:
// standard  'Standard Review'               1500 / 300 / 1200
// direct    'Direct Alum Selection'         2500 / 500 / 2000
// express   'Priority Express (24h)'        1000 /   0 / 1000
// cover_letter 'Cover Letter / Cold DM Audit' 1000 / 200 / 800
// v2_token  'V2 Re-Review Token'             500 / 100 /  400  (reviewer part → deferredPayoutCents)
export function formatCents(c: number): string; // 1500 → "$15.00"

// sla.ts
export type TicketStatus = 'draft'|'pending_payment'|'queued'|'claimed'|'submitted'|'completed'|'refunded'|'cancelled';
export const HOUR_MS = 3_600_000;
export const HARD_DEADLINE_MS = 48 * HOUR_MS, EXPRESS_DEADLINE_MS = 24 * HOUR_MS, CLAIM_WINDOW_MS = 12 * HOUR_MS, PENDING_PAYMENT_TTL_MS = 24 * HOUR_MS, MAX_REASSIGNS = 1;
export function deadlinesOnPayment(paidAt: Date, express: boolean): { hardDeadline: Date; expressDeadline: Date | null };
export function claimExpiry(claimedAt: Date, hardDeadline: Date): Date;
export type SlaTicket = { status: TicketStatus; createdAt: Date; hardDeadline: Date | null; claimExpiresAt: Date | null; reassignCount: number };
export type SlaAction = { type: 'none' } | { type: 'release_claim' } | { type: 'refund_full' } | { type: 'cancel_unpaid' };
export function nextSlaAction(t: SlaTicket, now: Date): SlaAction;
export function isExpressLate(t: { express: boolean; expressDeadline: Date | null }, submittedAt: Date): boolean;
export function canSubmit(t: { status: TicketStatus; hardDeadline: Date | null }, now: Date): boolean;
export function timeRemaining(deadline: Date, now: Date): string; // "11h 42m", "42m", "Overdue"

// match-score.ts
export const MATCH_THRESHOLD = 0.5;
export type MatchInput = { ticketIndustryTagId: string | null; roleWeights: Record<string, number>; reviewerTagIds: string[]; activeCount: number; maxSlots: number; avgTurnaroundMinutes: number | null };
export function slaScore(activeCount: number, maxSlots: number, avgTurnaroundMinutes: number | null): number;
export function matchScore(i: MatchInput): number; // rounded to 4 decimals
export function normalizeWeights(w: Record<string, number>): Record<string, number>; // non-negative ints summing to 100 (largest remainder); all-zero → equal split
```
Rules for `nextSlaAction` (first match wins):
1. `status ∈ {draft, pending_payment}` and `now - createdAt > PENDING_PAYMENT_TTL_MS` → `cancel_unpaid`
2. `status ∈ {queued, claimed}` and `hardDeadline` and `now > hardDeadline` → `refund_full`
3. `status = claimed` and `claimExpiresAt` and `now > claimExpiresAt` and `reassignCount < MAX_REASSIGNS` → `release_claim`
4. otherwise `none`

`slaScore = 0.5 * (1 - min(active/maxSlots, 1)) + 0.5 * (avg == null ? 0.5 : clamp(1 - avg/2880, 0, 1))`
`matchScore = 0.3 * (industry match ? 1 : 0) + 0.5 * Σ_{tag in roleWeights ∩ reviewerTags} weight/100 + 0.2 * slaScore`

- [ ] **Step 1: Failing tests.** `tests/unit/pricing.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { quote, formatCents } from '@/lib/pricing';
describe('quote', () => {
  it('standard review', () => expect(quote({ direct: false, express: false, coverLetter: false, v2Token: false }))
    .toMatchObject({ priceCents: 1500, platformFeeCents: 300, reviewerPayoutCents: 1200, deferredPayoutCents: 0 }));
  it('direct + all add-ons', () => {
    const q = quote({ direct: true, express: true, coverLetter: true, v2Token: true });
    expect(q.lineItems.map(l => l.key)).toEqual(['direct', 'express', 'cover_letter', 'v2_token']);
    expect(q).toMatchObject({ priceCents: 5000, platformFeeCents: 800, reviewerPayoutCents: 3800, deferredPayoutCents: 400 });
  });
  it('always balances', () => {
    for (const direct of [true, false]) for (const express of [true, false]) for (const coverLetter of [true, false]) for (const v2Token of [true, false]) {
      const q = quote({ direct, express, coverLetter, v2Token });
      expect(q.platformFeeCents + q.reviewerPayoutCents + q.deferredPayoutCents).toBe(q.priceCents);
    }
  });
  it('formats', () => expect(formatCents(1500)).toBe('$15.00'));
});
```
`tests/unit/sla.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { deadlinesOnPayment, claimExpiry, nextSlaAction, isExpressLate, canSubmit, timeRemaining, HOUR_MS } from '@/lib/sla';
const t0 = new Date('2026-01-01T00:00:00Z'); const at = (h: number) => new Date(t0.getTime() + h * HOUR_MS);
describe('sla', () => {
  it('sets deadlines', () => {
    expect(deadlinesOnPayment(t0, false)).toEqual({ hardDeadline: at(48), expressDeadline: null });
    expect(deadlinesOnPayment(t0, true)).toEqual({ hardDeadline: at(48), expressDeadline: at(24) });
  });
  it('caps claim window at the hard deadline', () => {
    expect(claimExpiry(at(0), at(48))).toEqual(at(12));
    expect(claimExpiry(at(40), at(48))).toEqual(at(48));
  });
  const base = { status: 'claimed' as const, createdAt: t0, hardDeadline: at(48), claimExpiresAt: at(12), reassignCount: 0 };
  it('releases an expired claim once', () => {
    expect(nextSlaAction(base, at(13))).toEqual({ type: 'release_claim' });
    expect(nextSlaAction({ ...base, reassignCount: 1 }, at(13))).toEqual({ type: 'none' });
  });
  it('refunds past the hard deadline (queued or claimed) and prefers refund over release', () => {
    expect(nextSlaAction(base, at(49))).toEqual({ type: 'refund_full' });
    expect(nextSlaAction({ ...base, status: 'queued', claimExpiresAt: null }, at(49))).toEqual({ type: 'refund_full' });
  });
  it('ignores finished tickets', () => {
    for (const status of ['completed', 'refunded', 'cancelled', 'submitted'] as const) expect(nextSlaAction({ ...base, status }, at(100))).toEqual({ type: 'none' });
  });
  it('cancels stale unpaid drafts', () => {
    expect(nextSlaAction({ ...base, status: 'pending_payment', hardDeadline: null, claimExpiresAt: null }, at(25))).toEqual({ type: 'cancel_unpaid' });
    expect(nextSlaAction({ ...base, status: 'draft', hardDeadline: null, claimExpiresAt: null }, at(23))).toEqual({ type: 'none' });
  });
  it('express lateness and submit window', () => {
    expect(isExpressLate({ express: true, expressDeadline: at(24) }, at(25))).toBe(true);
    expect(isExpressLate({ express: true, expressDeadline: at(24) }, at(23))).toBe(false);
    expect(isExpressLate({ express: false, expressDeadline: null }, at(47))).toBe(false);
    expect(canSubmit({ status: 'claimed', hardDeadline: at(48) }, at(47))).toBe(true);
    expect(canSubmit({ status: 'claimed', hardDeadline: at(48) }, at(49))).toBe(false);
    expect(canSubmit({ status: 'queued', hardDeadline: at(48) }, at(1))).toBe(false);
  });
  it('formats remaining time', () => {
    expect(timeRemaining(at(11.7), t0)).toBe('11h 42m');
    expect(timeRemaining(at(0.5), t0)).toBe('30m');
    expect(timeRemaining(t0, at(1))).toBe('Overdue');
  });
});
```
`tests/unit/match-score.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { matchScore, slaScore, normalizeWeights, MATCH_THRESHOLD } from '@/lib/match-score';
describe('match score', () => {
  it('matches the spec example', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { backend: 80, devops: 20 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: null })).toBe(0.85);
  });
  it('full match with fast reviewer', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { backend: 100 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: 0 })).toBe(1);
  });
  it('no role overlap stays below threshold', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { pm: 100 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: 0 })).toBeLessThan(MATCH_THRESHOLD);
  });
  it('sla score penalizes busy and slow reviewers', () => {
    expect(slaScore(3, 3, 2880)).toBe(0); expect(slaScore(0, 3, null)).toBe(0.75);
  });
  it('normalizes weights to 100', () => {
    expect(normalizeWeights({ a: 1, b: 1, c: 1 })).toEqual({ a: 34, b: 33, c: 33 });
    expect(normalizeWeights({ a: 80, b: 20 })).toEqual({ a: 80, b: 20 });
    expect(normalizeWeights({ a: 0, b: 0 })).toEqual({ a: 50, b: 50 });
  });
});
```
- [ ] **Step 2:** FAIL → implement all three → PASS.
- [ ] **Step 3:** Commit & push: `feat(core): pricing, SLA rules, match score`.

---

### Task 10: Matching SQL, queue, atomic claim, auto-accept, reviewer cards

**Files:**
- Create: `supabase/migrations/0002_matching.sql`, `src/server/matching.ts`, `src/server/realtime.ts`
- Modify: `tests/integration/helpers.ts` (add fixture builders)
- Test: `tests/integration/matching.test.ts`

**Interfaces:**
- SQL (all `security definer set search_path = public`; `revoke all ... from public, anon, authenticated; grant execute ... to service_role;` except `list_reviewer_cards` which is granted to `authenticated`):
  - `reviewer_active_count(p_reviewer uuid) returns int`
  - `reviewer_eligible(p_ticket public.tickets, p_reviewer uuid) returns boolean`
  - `sla_score(p_reviewer uuid) returns numeric`
  - `shares_role_tag(p_ticket public.tickets, p_reviewer uuid) returns boolean`
  - `match_score(p_ticket public.tickets, p_reviewer uuid) returns numeric`
  - `ticket_visible_to(p_ticket public.tickets, p_reviewer uuid) returns boolean` — eligible AND (general OR direct OR (shares_role_tag AND match_score ≥ 0.5))
  - `reviewer_queue(p_reviewer uuid) returns table(...)` (columns below)
  - `claim_ticket(p_ticket uuid, p_reviewer uuid, p_now timestamptz) returns boolean`
  - `pick_auto_accept_reviewer(p_ticket uuid) returns uuid`
  - `list_reviewer_cards(p_company uuid) returns table(user_id uuid, alias text, company_name text, tags text[], avg_turnaround_minutes int)`
- TS:
```ts
// server/matching.ts
export type QueueItem = { ticketId: string; mode: 'general' | 'specialized'; companyName: string | null; industryLabel: string | null;
  roleWeights: { tagId: string; label: string; weight: number }[]; express: boolean; hasCoverLetter: boolean; studentDomain: string | null;
  matchPercent: number; hardDeadline: string; expressDeadline: string | null; payoutCents: number; isDirect: boolean; isV2: boolean };
export async function getReviewerQueue(reviewerId: string): Promise<QueueItem[]>;
export async function claimTicket(reviewerId: string, ticketId: string, now?: Date): Promise<Result<void>>; // error 'already_claimed' when RPC returns false
export async function autoAssign(ticketId: string, now?: Date): Promise<string | null>;
export type ReviewerCard = { userId: string; alias: string; companyName: string; tags: string[]; avgTurnaroundMinutes: number | null };
export async function listReviewerCards(companyId: string | null, client?: SupabaseClient): Promise<ReviewerCard[]>; // defaults to createServerSupabase()
// server/realtime.ts
export async function broadcastQueueChanged(): Promise<void>; // channel 'queue', event 'changed'; never throws
```
- Test helpers added to `tests/integration/helpers.ts`:
```ts
export async function makeReviewer(opts: { companyDomain?: string; tagSlugs?: string[]; autoAccept?: boolean; maxSlots?: number; payoutsEnabled?: boolean; stripeAccountId?: string }): Promise<{ id: string; client: SupabaseClient; email: string }>;
//  createUser + insert reviewer_profiles (company default 'acme.test', alias 'Reviewer #' + random 4 hex, work_email_hash random) + reviewer_tags (default ['tech','backend-swe'])
export async function makeResume(ownerId: string): Promise<string>;
export async function disableAllAutoAccept(): Promise<void>; // admin: update reviewer_profiles set auto_accept=false where auto_accept // inserts resumes row with storage_path `${ownerId}/${uuid}.pdf`, page_count 1 (no file)
export async function makeQueuedTicket(applicantId: string, opts?: { mode?: 'general'|'specialized'; companyDomain?: string | null; industrySlug?: string | null; roleWeights?: Record<string, number> /* slug → weight */; directReviewerId?: string; express?: boolean; paidAt?: Date; parentTicketId?: string; priceCents?: number; payoutCents?: number }): Promise<string>;
//  inserts status 'queued', paid_at (default now), deadlines from deadlinesOnPayment, price/fee/payout from quote() unless overridden, stripe_payment_intent_id 'fake_pi_' + uuid
```

**SQL (write exactly; adjust only if Postgres rejects syntax):**
```sql
create or replace function public.reviewer_active_count(p_reviewer uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.tickets where reviewer_id = p_reviewer and status = 'claimed'
$$;

create or replace function public.reviewer_eligible(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reviewer_profiles r
    where r.user_id = p_reviewer
      and r.status = 'active'
      and p_reviewer <> p_ticket.applicant_id
      and public.reviewer_active_count(p_reviewer) < r.max_slots
      and (p_ticket.company_id is null or r.company_id = p_ticket.company_id)
      and (p_ticket.direct_reviewer_id is null or p_ticket.direct_reviewer_id = p_reviewer)
  )
$$;

create or replace function public.sla_score(p_reviewer uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select 0.5 * (1 - least(public.reviewer_active_count(r.user_id)::numeric / r.max_slots, 1))
       + 0.5 * coalesce(greatest(0, least(1, 1 - r.avg_turnaround_minutes::numeric / 2880)), 0.5)
  from public.reviewer_profiles r where r.user_id = p_reviewer
$$;

create or replace function public.shares_role_tag(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from jsonb_object_keys(p_ticket.role_weights) k
    join public.reviewer_tags rt on rt.tag_id = k::uuid and rt.reviewer_id = p_reviewer)
$$;

create or replace function public.match_score(p_ticket public.tickets, p_reviewer uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select round((
      0.3 * (case when p_ticket.industry_tag_id is not null and exists (
               select 1 from public.reviewer_tags rt where rt.reviewer_id = p_reviewer and rt.tag_id = p_ticket.industry_tag_id)
             then 1 else 0 end)
    + 0.5 * coalesce((select sum(w.value::numeric / 100) from jsonb_each_text(p_ticket.role_weights) w
                      where exists (select 1 from public.reviewer_tags rt where rt.reviewer_id = p_reviewer and rt.tag_id = w.key::uuid)), 0)
    + 0.2 * coalesce(public.sla_score(p_reviewer), 0)
  )::numeric, 4)
$$;

create or replace function public.ticket_visible_to(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.reviewer_eligible(p_ticket, p_reviewer) and (
    p_ticket.mode = 'general' or p_ticket.direct_reviewer_id is not null
    or (public.shares_role_tag(p_ticket, p_reviewer) and public.match_score(p_ticket, p_reviewer) >= 0.5))
$$;

create or replace function public.reviewer_queue(p_reviewer uuid)
returns table (ticket_id uuid, mode public.feedback_mode, company_name text, industry_label text, role_weights jsonb,
               express boolean, has_cover_letter boolean, student_domain text, match_score numeric,
               hard_deadline timestamptz, express_deadline timestamptz, payout_cents int, is_direct boolean, is_v2 boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.mode, c.name, tg.label, t.role_weights, t.express, t.cover_letter_text is not null,
         case when p.student_verified_at is not null then p.student_domain end,
         public.match_score(t, p_reviewer), t.hard_deadline, t.express_deadline, t.reviewer_payout_cents,
         t.direct_reviewer_id is not null, t.parent_ticket_id is not null
  from public.tickets t
  join public.profiles p on p.id = t.applicant_id
  left join public.companies c on c.id = t.company_id
  left join public.tags tg on tg.id = t.industry_tag_id
  where t.status = 'queued' and public.ticket_visible_to(t, p_reviewer)
  order by t.express desc, t.hard_deadline asc
$$;

create or replace function public.claim_ticket(p_ticket uuid, p_reviewer uuid, p_now timestamptz default now()) returns boolean
language plpgsql security definer set search_path = public as $$
declare t public.tickets;
begin
  select * into t from public.tickets where id = p_ticket for update;
  if not found or t.status <> 'queued' then return false; end if;
  if not public.ticket_visible_to(t, p_reviewer) then return false; end if;
  update public.tickets
     set status = 'claimed', reviewer_id = p_reviewer, claimed_at = p_now,
         claim_expires_at = least(p_now + interval '12 hours', t.hard_deadline)
   where id = p_ticket;
  return true;
end $$;

create or replace function public.pick_auto_accept_reviewer(p_ticket uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select r.user_id
  from public.tickets t cross join public.reviewer_profiles r
  where t.id = p_ticket and t.status = 'queued' and r.auto_accept and public.ticket_visible_to(t, r.user_id)
  order by case when t.mode = 'general' and t.direct_reviewer_id is null then public.sla_score(r.user_id)
                else public.match_score(t, r.user_id) end desc, r.verified_at asc
  limit 1
$$;

create or replace function public.list_reviewer_cards(p_company uuid default null)
returns table (user_id uuid, alias text, company_name text, tags text[], avg_turnaround_minutes int)
language sql stable security definer set search_path = public as $$
  select r.user_id, r.alias, c.name,
         coalesce(array_agg(tg.label order by tg.kind, tg.label) filter (where tg.id is not null), '{}'),
         r.avg_turnaround_minutes
  from public.reviewer_profiles r
  join public.companies c on c.id = r.company_id
  left join public.reviewer_tags rt on rt.reviewer_id = r.user_id
  left join public.tags tg on tg.id = rt.tag_id
  where r.status = 'active' and (p_company is null or r.company_id = p_company) and r.user_id <> auth.uid()
  group by r.user_id, r.alias, c.name, r.avg_turnaround_minutes
  order by r.avg_turnaround_minutes nulls last, r.alias
$$;

revoke all on function public.reviewer_active_count(uuid), public.reviewer_eligible(public.tickets, uuid), public.sla_score(uuid),
  public.shares_role_tag(public.tickets, uuid), public.match_score(public.tickets, uuid), public.ticket_visible_to(public.tickets, uuid),
  public.reviewer_queue(uuid), public.claim_ticket(uuid, uuid, timestamptz), public.pick_auto_accept_reviewer(uuid)
  from public, anon, authenticated;
grant execute on function public.reviewer_queue(uuid), public.claim_ticket(uuid, uuid, timestamptz), public.pick_auto_accept_reviewer(uuid) to service_role;
revoke all on function public.list_reviewer_cards(uuid) from public, anon;
grant execute on function public.list_reviewer_cards(uuid) to authenticated, service_role;
```
Note: `list_reviewer_cards` uses `auth.uid()`, so `listReviewerCards` in TS must call it with the **user-scoped** server client (`createServerSupabase()`), not the admin client. Accept an optional `client` parameter so tests can pass a user client.

**Shared-DB rule:** integration and E2E tests share one local database and never reset it between files. Any test file that creates auto-accept reviewers (`matching`, `tickets`, `sla`) must call `disableAllAutoAccept()` in `beforeEach` and `afterAll`, so leftover auto-accept reviewers never steal tickets. Task 13 adds a Playwright `globalSetup` (`tests/e2e/global-setup.ts`) that calls it as well.

- [ ] **Step 1: Write failing integration tests `tests/integration/matching.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, tagBySlug, companyByDomain } from './helpers';
import { getReviewerQueue, claimTicket, autoAssign, listReviewerCards } from '@/server/matching';
import { matchScore } from '@/lib/match-score';

describe('matching', () => {
  it('general tickets reach every eligible reviewer at the company, not other companies', async () => {
    const app = await createUser();
    const acme = await makeReviewer({ companyDomain: 'acme.test' });
    const globex = await makeReviewer({ companyDomain: 'globex.test' });
    const t = await makeQueuedTicket(app.id, { mode: 'general', companyDomain: 'acme.test' });
    expect((await getReviewerQueue(acme.id)).map(q => q.ticketId)).toContain(t);
    expect((await getReviewerQueue(globex.id)).map(q => q.ticketId)).not.toContain(t);
  });
  it('specialized tickets need a shared role tag and score ≥ 0.5; SQL matches TS', async () => {
    const app = await createUser();
    const be = await makeReviewer({ tagSlugs: ['tech', 'backend-swe'] });
    const pm = await makeReviewer({ tagSlugs: ['tech', 'product-management'] });
    const t = await makeQueuedTicket(app.id, { mode: 'specialized', companyDomain: null, industrySlug: 'tech', roleWeights: { 'backend-swe': 80, devops: 20 } });
    const q = (await getReviewerQueue(be.id)).find(x => x.ticketId === t)!;
    expect(q.matchPercent).toBe(85);
    expect((await getReviewerQueue(pm.id)).map(x => x.ticketId)).not.toContain(t);
    const tech = await tagBySlug('tech'); const backend = await tagBySlug('backend-swe'); const devops = await tagBySlug('devops');
    expect(matchScore({ ticketIndustryTagId: tech.id, roleWeights: { [backend.id]: 80, [devops.id]: 20 }, reviewerTagIds: [tech.id, backend.id], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: null })).toBe(q.matchPercent / 100);
  });
  it('never shows applicants their own ticket and hides identity in the projection', async () => {
    const both = await makeReviewer({});
    const t = await makeQueuedTicket(both.id, { mode: 'general', companyDomain: 'acme.test' });
    expect((await getReviewerQueue(both.id)).map(q => q.ticketId)).not.toContain(t);
    expect(await claimTicket(both.id, t)).toMatchObject({ ok: false });
    const other = await makeReviewer({});
    const item = (await getReviewerQueue(other.id)).find(q => q.ticketId === t)!;
    expect(Object.keys(item)).not.toContain('applicantId');
    expect(JSON.stringify(item)).not.toContain(both.email);
  });
  it('claim is atomic: exactly one of two concurrent claims wins', async () => {
    const app = await createUser();
    const r1 = await makeReviewer({}); const r2 = await makeReviewer({});
    const t = await makeQueuedTicket(app.id, { mode: 'general', companyDomain: 'acme.test' });
    const [a, b] = await Promise.all([claimTicket(r1.id, t), claimTicket(r2.id, t)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    const loser = a.ok ? b : a;
    expect(loser).toMatchObject({ ok: false, error: { code: 'already_claimed' } });
  });
  it('respects slot limits and vacation', async () => {
    const app = await createUser();
    const r = await makeReviewer({ maxSlots: 1 });
    const t1 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    const t2 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    expect((await claimTicket(r.id, t1)).ok).toBe(true);
    expect((await claimTicket(r.id, t2)).ok).toBe(false);
    await admin().from('reviewer_profiles').update({ status: 'vacation' }).eq('user_id', r.id);
    expect(await getReviewerQueue(r.id)).toEqual([]);
  });
  it('direct tickets only reach the chosen reviewer', async () => {
    const app = await createUser();
    const chosen = await makeReviewer({}); const other = await makeReviewer({});
    const t = await makeQueuedTicket(app.id, { companyDomain: null, directReviewerId: chosen.id });
    expect((await getReviewerQueue(other.id)).map(q => q.ticketId)).not.toContain(t);
    expect((await getReviewerQueue(chosen.id)).find(q => q.ticketId === t)?.isDirect).toBe(true);
  });
  it('auto-accept assigns the best auto-accepting reviewer', async () => {
    const app = await createUser();
    await makeReviewer({ companyDomain: 'globex.test', autoAccept: false });
    const auto = await makeReviewer({ companyDomain: 'globex.test', autoAccept: true });
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
    expect(await autoAssign(t)).toBe(auto.id);
    const row = await admin().from('tickets').select('status, reviewer_id, claim_expires_at').eq('id', t).single();
    expect(row.data).toMatchObject({ status: 'claimed', reviewer_id: auto.id });
    expect(row.data?.claim_expires_at).not.toBeNull();
  });
  it('lists anonymized reviewer cards for direct selection', async () => {
    const app = await createUser();
    const r = await makeReviewer({ companyDomain: 'globex.test' });
    const globex = await companyByDomain('globex.test');
    const cards = await listReviewerCards(globex.id, app.client);
    const card = cards.find(c => c.userId === r.id)!;
    expect(card.alias).toMatch(/^Reviewer #/); expect(card.companyName).toBe('Globex');
    expect(JSON.stringify(card)).not.toContain(r.email);
  });
});
```
Note the seed name for `globex.test` is `Globex`.
- [ ] **Step 2:** FAIL → write migration, `npm run db:reset`, implement `matching.ts`, `realtime.ts`, helpers → PASS. Re-run `rls.test.ts` and `verification.test.ts` too (db reset).
- [ ] **Step 3:** Commit & push: `feat(matching): SQL eligibility, match score, queue, atomic claim, auto-accept`.

---
## Phase 5 — Payments, tickets, dashboards

### Task 11: Payments providers (Stripe + fake)

**Files:**
- Create: `src/server/payments/types.ts`, `src/server/payments/fake.ts`, `src/server/payments/stripe.ts`, `src/server/payments/index.ts`
- Test: `tests/unit/payments.test.ts`

**Interfaces:** `PaymentsProvider` from Shared Interfaces, **with one change**: `transfer(req: { amountCents: number; destinationAccountId: string; ticketId: string; paymentIntentId: string })` — Stripe transfers use `source_transaction` (the PaymentIntent's `latest_charge`) so test-mode funds that are still pending can be transferred.
```ts
// fake.ts
export type FakeCall = { op: 'createCheckout' | 'transfer' | 'refund' | 'createConnectAccount' | 'onboardingLink' | 'getAccountStatus'; args: unknown };
export const fakeCalls: FakeCall[];             // appended on every call (tests inspect/clear it)
export function createFakePayments(): PaymentsProvider;
//  createCheckout → { sessionId: 'fake_cs_' + uuid, url: `${appUrl()}/dev/fake-checkout?session=<id>&ticket=<ticketId>` }
//  transfer → { transferId: 'fake_tr_' + uuid }; refund → { refundId: 'fake_re_' + uuid }
//  createConnectAccount → { accountId: 'fake_acct_' + uuid }
//  onboardingLink → { url: `${appUrl()}/dev/fake-onboarding?account=<id>&return=<encodeURIComponent(returnUrl)>` }
//  getAccountStatus → { payoutsEnabled: true }
// stripe.ts
export function createStripePayments(secretKey: string): PaymentsProvider;
export function stripeClient(): Stripe; // singleton from env.stripeSecretKey()
//  createCheckout: checkout.sessions.create({ mode: 'payment', line_items: items.map(li => ({ quantity: 1, price_data: { currency: 'usd', unit_amount: li.priceCents, product_data: { name: li.label } } })),
//     success_url, cancel_url, metadata: { ticket_id }, payment_intent_data: { metadata: { ticket_id }, transfer_group: ticketId } })
//  transfer: pi = paymentIntents.retrieve(paymentIntentId); transfers.create({ amount, currency: 'usd', destination, transfer_group: ticketId, source_transaction: pi.latest_charge as string, metadata: { ticket_id } })
//  refund: refunds.create({ payment_intent, amount })
//  createConnectAccount: accounts.create({ type: 'express', country: 'US', capabilities: { card_payments: { requested: true }, transfers: { requested: true } }, metadata: { user_id } })
//  onboardingLink: accountLinks.create({ account, refresh_url, return_url, type: 'account_onboarding' })
//  getAccountStatus: accounts.retrieve(id) → { payoutsEnabled: !!acct.payouts_enabled }
// index.ts
export function paymentsMode(): 'stripe' | 'fake'; // env PAYMENTS_PROVIDER, else stripe if STRIPE_SECRET_KEY set, else fake
export function getPayments(): PaymentsProvider;    // returns test override if set, else memoized provider for the mode
export function setPaymentsForTesting(p: PaymentsProvider | null): void;
```
- [ ] **Step 1: Failing test `tests/unit/payments.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { paymentsMode, getPayments, setPaymentsForTesting } from '@/server/payments';
import { fakeCalls } from '@/server/payments/fake';
beforeEach(() => { delete process.env.PAYMENTS_PROVIDER; delete process.env.STRIPE_SECRET_KEY; process.env.APP_URL = 'http://localhost:3000'; setPaymentsForTesting(null); fakeCalls.length = 0; });
describe('payments', () => {
  it('defaults to fake without a stripe key', () => expect(paymentsMode()).toBe('fake'));
  it('uses stripe when a key is present', () => { process.env.STRIPE_SECRET_KEY = 'sk_test_x'; expect(paymentsMode()).toBe('stripe'); });
  it('explicit setting wins', () => { process.env.STRIPE_SECRET_KEY = 'sk_test_x'; process.env.PAYMENTS_PROVIDER = 'fake'; expect(paymentsMode()).toBe('fake'); });
  it('fake checkout points at the dev page and records calls', async () => {
    const r = await getPayments().createCheckout({ ticketId: 't1', lineItems: [], successUrl: 's', cancelUrl: 'c' });
    expect(r.url).toMatch(/^http:\/\/localhost:3000\/dev\/fake-checkout\?session=fake_cs_.+&ticket=t1$/);
    expect(fakeCalls.map(c => c.op)).toEqual(['createCheckout']);
  });
});
```
- [ ] **Step 2:** FAIL → implement → PASS (the Stripe provider is exercised by the opt-in Stripe E2E in Task 21).
- [ ] **Step 3:** Commit & push: `feat(payments): provider interface with Stripe and fake implementations`.

---

### Task 12: Ticket service, checkout, webhooks, fake checkout

**Files:**
- Create: `src/server/tickets.ts`, `src/app/api/stripe/webhook/route.ts`, `src/app/dev/fake-checkout/page.tsx`, `src/app/api/dev/fake-checkout-complete/route.ts`
- Test: `tests/integration/tickets.test.ts`

**Interfaces:**
```ts
// server/tickets.ts
export const NewTicketSchema = z.object({
  resumeId: z.string().uuid(),
  mode: z.enum(['general', 'specialized']),
  companyId: z.string().uuid().nullable(),
  industryTagId: z.string().uuid().nullable(),
  roleWeights: z.record(z.string().uuid(), z.number().min(0).max(100)), // tagId → weight
  directReviewerId: z.string().uuid().nullable(),
  express: z.boolean(),
  coverLetterText: z.string().trim().max(5000).nullable(),
  v2Token: z.boolean(),
});
export type NewTicketInput = z.infer<typeof NewTicketSchema>;
export async function createDraftTicket(userId: string, input: NewTicketInput): Promise<Result<{ ticketId: string; quote: Quote }>>;
export async function startCheckout(userId: string, ticketId: string): Promise<Result<{ url: string }>>;
export async function handleCheckoutCompleted(args: { sessionId: string; paymentIntentId: string }, now?: Date): Promise<Result<{ ticketId: string; alreadyProcessed: boolean }>>;
export type ApplicantTicket = { id: string; status: TicketStatus; mode: 'general'|'specialized'; companyName: string | null; roleWeights: { label: string; weight: number }[];
  reviewerAlias: string | null; express: boolean; hardDeadline: string | null; expressDeadline: string | null; priceCents: number; refundedCents: number; createdAt: string; v2Token: boolean; v2TokenUsed: boolean; parentTicketId: string | null; resumeId: string };
export async function listApplicantTickets(userId: string): Promise<ApplicantTicket[]>;
export async function getApplicantTicket(userId: string, ticketId: string): Promise<ApplicantTicket | null>;
export async function getUserEmail(userId: string): Promise<string | null>; // admin.auth.admin.getUserById
```
**Validation rules in `createDraftTicket`** (error codes in parentheses): resume must be owned by user (`resume_not_found`); specialized → 1–3 role weights, all ids are `role` tags, normalized with `normalizeWeights` (`invalid_roles`); general → role weights ignored (store `{}`); `industryTagId` must be an `industry` tag if provided (`invalid_industry`); `directReviewerId` → must be an active reviewer, not the user, and same company if `companyId` given (`invalid_reviewer`); `coverLetterText` empty string → null; cover letter add-on = `coverLetterText != null`. Insert with status `draft` and quote amounts (`price_cents`, `platform_fee_cents`, `reviewer_payout_cents`, `deferred_payout_cents`).
**`startCheckout`:** ticket owned by user and in `draft` (`not_found` / `bad_state`); success URL `${appUrl()}/applicant/reviews/${id}?paid=1`, cancel URL `${appUrl()}/applicant/reviews/new?cancelled=1`; set `status='pending_payment'`, `stripe_checkout_session_id`.
**`handleCheckoutCompleted`:** find ticket by session id (`not_found`); conditional update `where status='pending_payment'` setting `status='queued', paid_at=now, stripe_payment_intent_id`, `hard_deadline`/`express_deadline` from `deadlinesOnPayment`; if 0 rows updated → `ok({ ticketId, alreadyProcessed: true })`. Then `autoAssign(ticketId, now)`, `broadcastQueueChanged()`, and email the applicant (subject `Your CampusCue review is in the queue`). Email failures are logged, never fail the call.
**Webhook route** (`runtime = 'nodejs'`): read raw `await req.text()`; if `paymentsMode() !== 'stripe'` → 404; verify with `stripeClient().webhooks.constructEvent(body, sig, stripeWebhookSecret())` (400 on failure); insert `stripe_events(id, type)` — on unique violation return `200 {duplicate:true}`; handle `checkout.session.completed` (→ `handleCheckoutCompleted({ sessionId: s.id, paymentIntentId: String(s.payment_intent) })`) and `account.updated` (→ `handleAccountUpdated` from Task 15 — until then, leave a `case` that returns 200); always 200 for unknown types.
**Fake checkout:** `/dev/fake-checkout` (404 via `notFound()` unless `paymentsMode()==='fake'`): requires user; shows heading `Test checkout`, line items and total for the ticket, banner "Fake payments mode — no real charge. Add Stripe keys to use Stripe Checkout.", button `Pay {total} (test)` → POST `/api/dev/fake-checkout-complete` `{ sessionId }` → server checks the ticket belongs to the user, calls `handleCheckoutCompleted({ sessionId, paymentIntentId: 'fake_pi_' + uuid })`, returns `{ redirect: successUrl }`; link `Cancel` → cancel URL.

- [ ] **Step 1: Failing tests `tests/integration/tickets.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createUser, makeResume, makeReviewer, tagBySlug, admin } from './helpers';
import { createDraftTicket, startCheckout, handleCheckoutCompleted } from '@/server/tickets';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(() => { setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });

const base = { companyId: null, industryTagId: null, roleWeights: {}, directReviewerId: null, express: false, coverLetterText: null, v2Token: false };

describe('tickets', () => {
  it('creates a draft with the quoted amounts and normalized weights', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const be = await tagBySlug('backend-swe'); const pm = await tagBySlug('product-management');
    const r = await createDraftTicket(u.id, { ...base, resumeId, mode: 'specialized', roleWeights: { [be.id]: 3, [pm.id]: 1 }, express: true });
    expect(r.ok).toBe(true);
    const t = await admin().from('tickets').select('*').eq('id', (r as any).data.ticketId).single();
    expect(t.data).toMatchObject({ status: 'draft', price_cents: 2500, platform_fee_cents: 300, reviewer_payout_cents: 2200, role_weights: { [be.id]: 75, [pm.id]: 25 } });
  });
  it('rejects bad input', async () => {
    const u = await createUser(); const other = await createUser(); const resumeId = await makeResume(other.id);
    expect(await createDraftTicket(u.id, { ...base, resumeId, mode: 'general' })).toMatchObject({ ok: false, error: { code: 'resume_not_found' } });
    const mine = await makeResume(u.id);
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'specialized' })).toMatchObject({ ok: false, error: { code: 'invalid_roles' } });
    const tech = await tagBySlug('tech');
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'specialized', roleWeights: { [tech.id]: 100 } })).toMatchObject({ ok: false, error: { code: 'invalid_roles' } });
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'general', directReviewerId: u.id })).toMatchObject({ ok: false, error: { code: 'invalid_reviewer' } });
  });
  it('checkout → payment completes → queued with deadlines; duplicate completion is a no-op', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const d: any = await createDraftTicket(u.id, { ...base, resumeId, mode: 'general', express: true });
    const c: any = await startCheckout(u.id, d.data.ticketId);
    expect(c.data.url).toContain('/dev/fake-checkout');
    const row = await admin().from('tickets').select('stripe_checkout_session_id,status').eq('id', d.data.ticketId).single();
    expect(row.data?.status).toBe('pending_payment');
    const now = new Date('2026-03-01T12:00:00Z');
    const first = await handleCheckoutCompleted({ sessionId: row.data!.stripe_checkout_session_id!, paymentIntentId: 'fake_pi_1' }, now);
    expect(first).toMatchObject({ ok: true, data: { alreadyProcessed: false } });
    const t = await admin().from('tickets').select('*').eq('id', d.data.ticketId).single();
    expect(t.data?.status).toBe('queued');
    expect(new Date(t.data!.hard_deadline!).toISOString()).toBe('2026-03-03T12:00:00.000Z');
    expect(new Date(t.data!.express_deadline!).toISOString()).toBe('2026-03-02T12:00:00.000Z');
    const second = await handleCheckoutCompleted({ sessionId: row.data!.stripe_checkout_session_id!, paymentIntentId: 'fake_pi_1' }, now);
    expect(second).toMatchObject({ ok: true, data: { alreadyProcessed: true } });
  });
  it('auto-accept claims on payment', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const rev = await makeReviewer({ companyDomain: 'globex.test', autoAccept: true });
    const globex = (await admin().from('companies').select('id').eq('domain', 'globex.test').single()).data!.id;
    const d: any = await createDraftTicket(u.id, { ...base, resumeId, mode: 'general', companyId: globex });
    await startCheckout(u.id, d.data.ticketId);
    const sid = (await admin().from('tickets').select('stripe_checkout_session_id').eq('id', d.data.ticketId).single()).data!.stripe_checkout_session_id!;
    await handleCheckoutCompleted({ sessionId: sid, paymentIntentId: 'fake_pi_2' });
    const t = await admin().from('tickets').select('status, reviewer_id').eq('id', d.data.ticketId).single();
    expect(t.data).toEqual({ status: 'claimed', reviewer_id: rev.id });
  });
});
```
Note: the auto-accept test can collide with auto-accept reviewers created by other test files at `globex.test`; to keep it deterministic, `makeReviewer` must default `autoAccept: false`, and this test sets every other `globex.test` reviewer's `auto_accept=false` first.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit & push: `feat(tickets): draft, checkout, payment webhook, fake checkout`.

---

### Task 13: New Review wizard and applicant dashboard

**Files:**
- Create: `src/app/applicant/reviews/new/page.tsx`, `src/components/NewReviewWizard.tsx`, `src/components/FeedbackModeToggle.tsx`, `src/components/RoleBalanceSliders.tsx`, `src/components/ReviewerPicker.tsx`, `src/components/QuoteSummary.tsx`, `src/components/StatusBadge.tsx`, `src/components/ScopeBadge.tsx`, `src/app/actions/tickets.ts`, `src/app/applicant/reviews/[id]/page.tsx` (status part only — results come in Task 19)
- Modify: `src/app/applicant/page.tsx`
- Test: `tests/e2e/applicant-order.spec.ts`

**Interfaces:**
- Consumes: `createDraftTicket`, `startCheckout`, `listApplicantTickets`, `getApplicantTicket`, `listReviewerCards`, `listResumes`, `quote`, `formatCents`, `normalizeWeights`, `timeRemaining`.
- Produces: server action `submitNewReview(input: NewTicketInput): Promise<Result<{ url: string }>>` (create draft + start checkout; returns checkout URL, client does `window.location.assign(url)`); components `StatusBadge({ status })` (labels: draft "Draft", pending_payment "Awaiting payment", queued "In queue", claimed "In review", submitted/completed "Completed", refunded "Refunded", cancelled "Cancelled"; `data-testid="status-badge"`), `ScopeBadge({ mode })` (text `GENERAL` / `SPECIALIZED`, `data-testid="scope-badge"`).

**Wizard UI (single page, sectioned, labels exact):**
1. `Resume` — select labeled `Resume` with the user's resumes; link `Upload a new resume` → `/applicant/resumes/new?returnTo=/applicant/reviews/new`. If none exist, show only the link.
2. `Feedback mode` — `FeedbackModeToggle`: radio-group styled as a switch with options `General Feedback` and `Specialized Feedback`, each with the spec's one-line description (General: "Any verified employee at the company — framing, formatting, narrative, culture fit. Fastest." / Specialized: "Routed to verified role experts — hard skills and domain depth.").
3. `Target` — select `Target company` (first option `Any company (alumni pool)` = null, then companies alphabetically); select `Industry` (optional, industry tags).
4. Specialized only — `RoleBalanceSliders`: `Add role` select (role tags, max 3), one range slider per role labeled with the tag label (0–100, step 5), live normalized percentages displayed (`data-testid="role-weight-<slug>"` showing e.g. `80%`), remove buttons `Remove <label>`.
5. `Reviewer` — checkbox `Choose a specific reviewer (Direct Alum Selection, $25)`; when checked, `ReviewerPicker` shows cards from `listReviewerCards(companyId)` (alias, company, tags, avg turnaround) as radio options labeled by alias.
6. `Add-ons` — checkboxes `Priority Express (+$10, 24h)`, `Cover Letter / Cold DM Audit (+$10)` (reveals textarea `Cover letter or cold DM text`, max 5000), `V2 Re-Review Token (+$5)`.
7. `QuoteSummary` — line items and total (`data-testid="quote-total"`), copy "One-time payment. No subscription." and "Referrals are never for sale — payment covers document feedback only."
8. Button `Continue to payment` → `submitNewReview` → redirect to checkout URL. Errors shown in `role="alert"`. If `?cancelled=1` show notice "Checkout cancelled — your draft was saved." (drafts remain; dashboard lists them with status "Draft" and a `Resume checkout` link that calls `startCheckout` again if the ticket is still `draft`; if it is `pending_payment`, create a fresh checkout via a new action `retryCheckout(ticketId)` that resets `status` to `draft` then calls `startCheckout`).

**Applicant dashboard `/applicant`:** heading `Applicant Dashboard`; button-link `New Review`; list `data-testid="ticket-row"` with company (or "Any company"), `ScopeBadge`, `StatusBadge`, created date, time remaining (when queued/claimed), link `View`. Banner linking to student verification if unverified (`Get your Verified Student badge`).

**Ticket page `/applicant/reviews/[id]` (status part):** heading `Review details`; `Payment received — your review is in the queue.` banner when `?paid=1`; `ScopeBadge`; role weights (`80% Backend SWE / 20% DevOps`); status timeline; reviewer alias when claimed (`Matched to Reviewer #A7F2`); privacy line `🔒 All PII masked (name, contact, links hidden)`; deadlines; `Download redacted preview` link (signed URL). 404 if not the owner.

- [ ] **Step 0:** Add `tests/e2e/global-setup.ts` (wired as `globalSetup` in `playwright.config.ts`) that loads `.env.local` and calls `disableAllAutoAccept()` from `tests/integration/helpers.ts`.
- [ ] **Step 1: E2E `tests/e2e/applicant-order.spec.ts`:**
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';

test('applicant orders a specialized express review through fake checkout', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await page.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await page.goto('/applicant/reviews/new');
  await page.getByLabel('Specialized Feedback').check();
  await page.getByLabel('Target company').selectOption({ label: 'Acme Corp' });
  await page.getByLabel('Industry').selectOption({ label: 'Tech/Software' });
  await page.getByLabel('Add role').selectOption({ label: 'Backend SWE' });
  await page.getByLabel('Add role').selectOption({ label: 'DevOps' });
  await page.getByLabel('Backend SWE').fill('80');
  await page.getByLabel('DevOps').fill('20');
  await expect(page.getByTestId('role-weight-backend-swe')).toHaveText('80%');
  await page.getByLabel('Priority Express (+$10, 24h)').check();
  await expect(page.getByTestId('quote-total')).toHaveText('$25.00');
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(page.getByRole('heading', { name: 'Test checkout' })).toBeVisible();
  await page.getByRole('button', { name: /Pay \$25\.00 \(test\)/ }).click();
  await expect(page.getByText('Payment received — your review is in the queue.')).toBeVisible();
  await expect(page.getByTestId('scope-badge')).toHaveText('SPECIALIZED');
  await expect(page.getByTestId('status-badge')).toHaveText('In queue');
  await page.goto('/applicant');
  await expect(page.getByTestId('ticket-row')).toHaveCount(1);
});
```
(Range inputs: Playwright `fill` works on `type=range`; if not, set via `evaluate` + dispatch `input`/`change`.)
- [ ] **Step 2:** Implement until green. All checks green. Commit & push: `feat(applicant): new review wizard, dashboard, ticket status page`.

---

### Task 14: Reviewer queue dashboard

**Files:**
- Create: `src/components/QueueList.tsx`, `src/components/QueueCard.tsx`, `src/components/Countdown.tsx`, `src/components/ReviewerSettingsToggles.tsx`, `src/app/actions/queue.ts`
- Modify: `src/app/reviewer/page.tsx`, `src/server/reviewer.ts` (add `getReviewerDashboard`)
- Test: `tests/e2e/reviewer-queue.spec.ts`

**Interfaces:**
- Produces: `getReviewerDashboard(reviewerId) → { alias, companyName, tags: { id, label, kind }[], status, autoAccept, maxSlots, activeTickets: { id, hardDeadline, claimExpiresAt, mode }[], monthEarningsCents: number, payoutsEnabled: boolean }` (monthEarningsCents = sum of `reviewer_payout_cents` for tickets with this reviewer, status `completed`, `submitted_at` in the current calendar month UTC); server actions `claimAction(ticketId) → Result<void>` (on success `redirect('/reviewer/review/' + ticketId)`), `refreshQueue() → QueueItem[]`, `updateReviewerSettings({ autoAccept?, status? })`.
- **Dashboard layout (`/reviewer`):** heading `Reviewer Dashboard`; `My verified tags` chips; company + alias; `Queue status: Active (n/3 slots)` (`data-testid="slot-status"`) or `Vacation`; `Earnings this month: $X` (`data-testid="month-earnings"`); toggles `Auto-Accept` and `Vacation Mode` (switches with those accessible names); link `Edit tags`; payouts nudge if `!payoutsEnabled` ("Set up payouts to receive earnings" → `/reviewer/payouts`).
  - `In progress` section: claimed tickets with `Countdown` and `Continue review` link.
  - `Available tickets` section: `QueueList` (client) renders `QueueCard`s (`data-testid="queue-card"`, `data-ticket-id`): `ScopeBadge`, `EXPRESS` pill, `Verified Student · <domain>` pill, `DIRECT` / `V2` pills, company (or "Any company"), industry, role-weight bars (`80% Backend SWE`), `Match {n}%` (`data-testid="match-score"`, specialized only), payout (`$12.00`), countdown to hard deadline, cover-letter indicator, button `Start review`. Empty state: "No matching tickets right now."
  - Live refresh: subscribe with the browser client to Realtime broadcast channel `queue` event `changed` → call `refreshQueue()`; also poll every 15 s as a fallback.
  - Claim failure shows `role="alert"` "Ticket already claimed" and refreshes.

- [ ] **Step 1: E2E `tests/e2e/reviewer-queue.spec.ts`** — uses two browser contexts:
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { becomeReviewer, orderReview } from './helpers/flows';

test('specialized ticket shows match score and can be claimed', async ({ browser }) => {
  const rc = await browser.newContext(); const rp = await rc.newPage();
  await signUpAndConfirm(rp, { fullName: 'Riley Reviewer', email: `rr.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(rp, { workEmail: `rr.${Date.now()}@acme.test`, tags: ['Tech/Software', 'Backend SWE'] });

  const ac = await browser.newContext(); const ap = await ac.newPage();
  await signUpAndConfirm(ap, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  const ticketId = await orderReview(ap, { mode: 'specialized', company: 'Acme Corp', industry: 'Tech/Software', roles: { 'Backend SWE': 80, 'DevOps': 20 } });

  await rp.goto('/reviewer');
  const card = rp.locator(`[data-testid="queue-card"][data-ticket-id="${ticketId}"]`);
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card.getByTestId('scope-badge')).toHaveText('SPECIALIZED');
  await expect(card.getByTestId('match-score')).toHaveText(/Match \d+%/);
  await card.getByRole('button', { name: 'Start review' }).click();
  await expect(rp).toHaveURL(new RegExp(`/reviewer/review/${ticketId}`));
});
```
Create `tests/e2e/helpers/flows.ts` with:
  - `becomeReviewer(page, { workEmail, tags: string[] })` — toggles Reviewer Mode, completes OTP via mailbox, checks the given tag labels, saves.
  - `uploadFixtureResume(page)` — Redaction Studio upload of `tests/fixtures/resume.pdf`, returns nothing.
  - `orderReview(page, { mode: 'general'|'specialized'; company?: string; industry?: string; roles?: Record<string, number>; express?: boolean; coverLetter?: string; v2?: boolean; directAlias?: string }) → Promise<string /* ticketId */>` — uploads the fixture if the user has no resume, fills the wizard, pays via fake checkout, returns the id parsed from the `/applicant/reviews/<id>` URL.
  (The reviewer page at `/reviewer/review/[id]` may be a stub heading `Review canvas` until Task 17.)
- [ ] **Step 2:** Implement until green. All checks green. Commit & push: `feat(reviewer): live queue dashboard with match scores, claim, settings`.

---

### Task 15: Connect onboarding, payouts, earnings

**Files:**
- Create: `src/server/payouts.ts`, `src/app/reviewer/payouts/page.tsx`, `src/app/actions/payouts.ts`, `src/app/dev/fake-onboarding/page.tsx`, `src/app/api/dev/fake-onboarding-complete/route.ts`
- Modify: `src/app/api/stripe/webhook/route.ts` (handle `account.updated`)
- Test: `tests/integration/payouts.test.ts`

**Interfaces:**
```ts
// server/payouts.ts
export async function startOnboarding(reviewerId: string): Promise<Result<{ url: string }>>; // creates connect account if missing (stores stripe_account_id), returns onboarding link; return_url `${appUrl()}/reviewer/payouts?returned=1`, refresh_url `${appUrl()}/reviewer/payouts?refresh=1`
export async function syncAccountStatus(reviewerId: string): Promise<{ payoutsEnabled: boolean }>; // getAccountStatus → update reviewer_profiles.payouts_enabled → if true releasePendingPayouts
export async function handleAccountUpdated(accountId: string, payoutsEnabled: boolean): Promise<void>; // find reviewer by stripe_account_id, update, release if enabled
export async function payoutForTicket(ticketId: string): Promise<Result<{ status: 'transferred' | 'pending_payout' | 'none' }>>;
//   amount = tickets.reviewer_payout_cents; if amount <= 0 → payout_status 'none'.
//   reviewer !payouts_enabled or no stripe_account_id → payout_status 'pending_payout'.
//   else transfer({ amountCents, destinationAccountId, ticketId, paymentIntentId: ticket.stripe_payment_intent_id ?? parent ticket's }) → stripe_transfer_id, payout_status 'transferred'.
//   Idempotent: if payout_status already 'transferred' → ok('transferred') without calling transfer.
export async function releasePendingPayouts(reviewerId: string): Promise<number>; // payoutForTicket for each 'pending_payout' ticket; returns count transferred
export async function monthEarningsCents(reviewerId: string, now?: Date): Promise<number>;
```
- `/reviewer/payouts`: heading `Payouts`; status line `Payouts enabled` / `Payouts not set up`; button `Set up payouts` (or `Update payout details`) → `startOnboarding` → redirect; on `?returned=1` call `syncAccountStatus`; list of completed reviews with payout status (`Paid out`, `Pending — finish payout setup`), totals, month earnings. Copy: "Payments are for document feedback only. Referrals are never paid."
- `/dev/fake-onboarding` (fake mode only): heading `Test payout onboarding`, button `Complete onboarding (test)` → POST `/api/dev/fake-onboarding-complete` `{ account }` → server sets `payouts_enabled=true` for the reviewer that owns that account (must be the current user) and runs `releasePendingPayouts`, then redirects to `return`.
- Webhook `account.updated` → `handleAccountUpdated(account.id, !!account.payouts_enabled)`.

- [ ] **Step 1: Failing tests `tests/integration/payouts.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket } from './helpers';
import { payoutForTicket, releasePendingPayouts, startOnboarding, monthEarningsCents } from '@/server/payouts';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(() => { setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });

async function completedTicket(reviewerId: string) {
  const app = await createUser();
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
  await admin().from('tickets').update({ status: 'completed', reviewer_id: reviewerId, submitted_at: new Date().toISOString() }).eq('id', t);
  return t;
}
describe('payouts', () => {
  it('holds payouts until onboarding, then releases them once', async () => {
    const r = await makeReviewer({});
    const t = await completedTicket(r.id);
    expect(await payoutForTicket(t)).toEqual({ ok: true, data: { status: 'pending_payout' } });
    const ob: any = await startOnboarding(r.id);
    expect(ob.data.url).toContain('/dev/fake-onboarding');
    await admin().from('reviewer_profiles').update({ payouts_enabled: true }).eq('user_id', r.id);
    expect(await releasePendingPayouts(r.id)).toBe(1);
    expect(await releasePendingPayouts(r.id)).toBe(0);
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(1);
    expect((fakeCalls.find(c => c.op === 'transfer')!.args as any).amountCents).toBe(1200);
    const row = await admin().from('tickets').select('payout_status, stripe_transfer_id').eq('id', t).single();
    expect(row.data?.payout_status).toBe('transferred'); expect(row.data?.stripe_transfer_id).toMatch(/^fake_tr_/);
  });
  it('transfers immediately when payouts are enabled and is idempotent', async () => {
    const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_x' });
    const t = await completedTicket(r.id);
    await payoutForTicket(t); await payoutForTicket(t);
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(1);
  });
  it('sums this month earnings', async () => {
    const r = await makeReviewer({});
    await completedTicket(r.id); await completedTicket(r.id);
    expect(await monthEarningsCents(r.id)).toBe(2400);
  });
});
```
- [ ] **Step 2:** FAIL → implement → PASS. Wire `monthEarningsCents` into `getReviewerDashboard`.
- [ ] **Step 3:** Commit & push: `feat(payouts): Connect onboarding, escrowed transfers, earnings`.

---
## Phase 6 — Review canvas, dictation, SLA worker

### Task 16: Transcript validator and speech engine wrapper

**Files:**
- Create: `src/lib/dictation/transcript.ts`, `src/lib/dictation/speech-engine.ts`, `tests/e2e/helpers/mock-speech.ts`
- Test: `tests/unit/transcript.test.ts`, `tests/unit/speech-engine.test.ts`

**Interfaces:**
- `transcript.ts` — exactly as in Shared Interfaces, plus `export function wordList(s: string): string[]` and `export function makeSpeechSegment(text: string, startedAt: number, endedAt: number, id?: string): Segment` / `makeTypedSegment(text: string, at: number, id?: string): Segment`.
- `speech-engine.ts`:
```ts
export type SpeechErrorCode = 'not-allowed' | 'no-speech' | 'network' | 'audio-capture' | 'aborted' | 'unknown';
export type SpeechEvent =
  | { type: 'final'; text: string; startedAt: number; endedAt: number }
  | { type: 'interim'; text: string }
  | { type: 'error'; code: SpeechErrorCode; message: string }
  | { type: 'state'; listening: boolean };
export interface RecognitionLike { continuous: boolean; interimResults: boolean; lang: string; start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null; onstart: (() => void) | null; }
export type RecognitionCtor = new () => RecognitionLike;
export function getRecognitionCtor(win?: any): RecognitionCtor | null; // win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
export function isSpeechSupported(win?: any): boolean;
export function mapSpeechError(code: string): { code: SpeechErrorCode; message: string };
//  not-allowed/service-not-allowed → 'not-allowed', "Microphone access is blocked. Allow it in your browser's site settings and try again."
//  no-speech → "We didn't hear anything. Try again closer to your mic."; network → "Speech service unreachable. Check your connection."
//  audio-capture → "No microphone found."; aborted → "Dictation stopped."; else 'unknown', "Dictation error. Try again."
export function createSpeechEngine(opts: { onEvent: (e: SpeechEvent) => void; lang?: string; clock?: () => number; ctor?: RecognitionCtor | null }): { start(): void; stop(): void; dispose(): void; readonly listening: boolean };
```
Engine behavior: `continuous = true`, `interimResults = true`, `lang` default `'en-US'`. `start()` sets `wantListening = true`, `boundary = clock()`, calls `rec.start()`, emits `state:true` on `onstart`. `onresult(e)`: for `i` from `e.resultIndex` to `e.results.length-1`: if `results[i].isFinal` → text = `results[i][0].transcript.trim()`; if non-empty emit `final` with `startedAt = boundary`, `endedAt = clock()`, then `boundary = endedAt`; else accumulate interim text and emit `interim`. `onerror(e)` → emit mapped error; for `not-allowed`/`audio-capture` set `wantListening = false`. `onend` → if `wantListening` restart (`rec.start()`, keep `boundary = clock()`), else emit `state:false`. `stop()` → `wantListening=false; rec.stop()`. `dispose()` → `wantListening=false; rec.abort()`; handlers nulled. The engine never touches `getUserMedia` or audio buffers.

- [ ] **Step 1: Failing tests `tests/unit/transcript.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { analyzeTranscript, validateTranscript, finalText, makeSpeechSegment, makeTypedSegment } from '@/lib/dictation/transcript';
const words = (n: number, w = 'word') => Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ');
const speech = (n: number, startMs: number, durMs: number) => makeSpeechSegment(words(n), startMs, startMs + durMs);

describe('transcript', () => {
  it('accepts 80 dictated words over 32s', () => {
    const segs = [speech(40, 0, 16000), speech(40, 16000, 16000)];
    const r = validateTranscript(segs);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({ speechWords: 80, typedWords: 0, totalWords: 80, speechDurationMs: 32000, speechSpanMs: 32000 });
  });
  it('rejects too few speech words', () => {
    const r = validateTranscript([speech(50, 0, 25000)]);
    expect(r.ok).toBe(false); expect(r.errors.join()).toMatch(/at least 75 words/);
  });
  it('counts edits to speech as typed words, keeps unchanged words as speech', () => {
    const s = speech(80, 0, 40000);
    s.text = s.originalText.replace('word3', 'actually improved') ;
    const st = analyzeTranscript([s]);
    expect(st.speechWords).toBe(79); expect(st.typedWords).toBe(2);
  });
  it('caps typed text at 30%', () => {
    const r = validateTranscript([speech(80, 0, 40000), makeTypedSegment(words(40, 't'), 41000)]);
    expect(r.ok).toBe(false); expect(r.errors.join()).toMatch(/30%/);
    expect(validateTranscript([speech(80, 0, 40000), makeTypedSegment(words(30, 't'), 41000)]).ok).toBe(true);
  });
  it('rejects implausible pace (pasted-in speech) and short spans', () => {
    expect(validateTranscript([speech(100, 0, 2000)]).errors.join()).toMatch(/pace/);
    expect(validateTranscript([speech(76, 0, 19000)]).errors.join()).toMatch(/20 seconds/);
  });
  it('joins final text in order', () => {
    expect(finalText([makeSpeechSegment('hello there', 0, 1000), makeTypedSegment('typed bit', 2000)])).toBe('hello there typed bit');
  });
  it('handles empty input', () => {
    expect(validateTranscript([]).ok).toBe(false);
  });
});
```
Implementation rules: `wordList` = lowercased, punctuation-stripped (`/[^\p{L}\p{N}'-]+/gu` → space), split on whitespace. For speech segments `kept = lcsLength(wordList(originalText), wordList(text))`, `speechWords += kept`, `typedWords += wordList(text).length - kept`; speech duration/span only from speech segments with non-empty `originalText`. Pace = (Σ original speech words) / (speechDurationMs/1000); duration 0 with words > 0 counts as implausible. Error strings: `Dictate at least ${min} words (you have ${n}).`, `Typed text is limited to ${pct}% of the transcript.`, `Dictation pace looks implausible — speak your feedback naturally.`, `Dictation must span at least ${s} seconds.`
`tests/unit/speech-engine.test.ts` — drive a fake ctor:
```ts
import { describe, it, expect } from 'vitest';
import { createSpeechEngine, mapSpeechError, isSpeechSupported, type RecognitionLike, type SpeechEvent } from '@/lib/dictation/speech-engine';
class FakeRec implements RecognitionLike {
  static last: FakeRec; continuous = false; interimResults = false; lang = ''; started = 0; aborted = false;
  onresult: any = null; onerror: any = null; onend: any = null; onstart: any = null;
  constructor() { FakeRec.last = this; }
  start() { this.started++; this.onstart?.(); } stop() { this.onend?.(); } abort() { this.aborted = true; }
}
const result = (texts: [string, boolean][], resultIndex = 0) => ({ resultIndex, results: texts.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) });

describe('speech engine', () => {
  it('emits final segments with contiguous timestamps', () => {
    let t = 1000; const events: SpeechEvent[] = [];
    const eng = createSpeechEngine({ onEvent: e => events.push(e), clock: () => t, ctor: FakeRec });
    eng.start(); t = 5000; FakeRec.last.onresult(result([['hello world', true]]));
    t = 9000; FakeRec.last.onresult(result([['hello world', true], ['second part', true]], 1));
    const finals = events.filter(e => e.type === 'final');
    expect(finals).toEqual([{ type: 'final', text: 'hello world', startedAt: 1000, endedAt: 5000 }, { type: 'final', text: 'second part', startedAt: 5000, endedAt: 9000 }]);
    expect(FakeRec.last.continuous).toBe(true); expect(FakeRec.last.interimResults).toBe(true);
  });
  it('auto-restarts on end while listening, not after stop', () => {
    const eng = createSpeechEngine({ onEvent: () => {}, ctor: FakeRec });
    eng.start(); FakeRec.last.onend(); expect(FakeRec.last.started).toBe(2);
    eng.stop(); expect(FakeRec.last.started).toBe(2);
  });
  it('maps errors and stops restarting on permission denial', () => {
    const events: SpeechEvent[] = [];
    const eng = createSpeechEngine({ onEvent: e => events.push(e), ctor: FakeRec });
    eng.start(); FakeRec.last.onerror({ error: 'not-allowed' }); FakeRec.last.onend();
    expect(events).toContainEqual(expect.objectContaining({ type: 'error', code: 'not-allowed' }));
    expect(FakeRec.last.started).toBe(1);
    expect(mapSpeechError('weird').code).toBe('unknown');
  });
  it('detects support', () => {
    expect(isSpeechSupported({})).toBe(false);
    expect(isSpeechSupported({ webkitSpeechRecognition: FakeRec })).toBe(true);
  });
});
```
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3: E2E mock** `tests/e2e/helpers/mock-speech.ts`:
```ts
import type { Page } from '@playwright/test';
export async function installMockSpeech(page: Page) {
  await page.addInitScript(() => {
    class MockRecognition {
      continuous = false; interimResults = false; lang = 'en-US';
      onresult: any = null; onerror: any = null; onend: any = null; onstart: any = null;
      private results: any[] = [];
      start() { (window as any).__mockSpeech.active = this; setTimeout(() => this.onstart?.(), 0); }
      stop() { setTimeout(() => this.onend?.(), 0); (window as any).__mockSpeech.active = null; }
      abort() { (window as any).__mockSpeech.active = null; }
      emit(text: string) {
        const r: any = [{ transcript: text, confidence: 0.95 }]; r.isFinal = true;
        this.results.push(r);
        this.onresult?.({ resultIndex: this.results.length - 1, results: this.results });
      }
    }
    (window as any).SpeechRecognition = MockRecognition;
    (window as any).webkitSpeechRecognition = MockRecognition;
    (window as any).__mockSpeech = {
      active: null as any,
      say(text: string, ms: number) { return new Promise<void>(res => setTimeout(() => { (window as any).__mockSpeech.active?.emit(text); res(); }, ms)); },
    };
  });
}
export async function removeSpeechSupport(page: Page) {
  await page.addInitScript(() => { delete (window as any).SpeechRecognition; delete (window as any).webkitSpeechRecognition; });
}
/** Speaks `n` utterances of `wordsEach` words, each taking `msEach` ms (default 3 × 30 words × 8 s ≈ 24 s, 3.75 wps). */
export async function dictate(page: Page, opts: { utterances?: number; wordsEach?: number; msEach?: number } = {}) {
  const { utterances = 3, wordsEach = 30, msEach = 8000 } = opts;
  for (let u = 0; u < utterances; u++) {
    const text = Array.from({ length: wordsEach }, (_, i) => ['strong', 'impact', 'quantify', 'bullet', 'clarity', 'tighten'][i % 6]).join(' ');
    await page.evaluate(([t, ms]) => (window as any).__mockSpeech.say(t, ms), [text, msEach] as const);
  }
}
```
- [ ] **Step 4:** Commit & push: `feat(dictation): transcript authenticity validator and speech engine`.

---

### Task 17: Review canvas — PDF pins, Dictation Studio, submission

**Files:**
- Create: `src/components/PdfCanvas.tsx`, `src/components/PinList.tsx`, `src/components/DictationStudio.tsx`, `src/components/ReviewCanvas.tsx`, `src/server/reviews.ts`, `src/app/actions/reviews.ts`
- Modify: `src/app/reviewer/review/[ticketId]/page.tsx`
- Test: `tests/integration/reviews.test.ts`, `tests/e2e/review-canvas.spec.ts`

**Interfaces:**
```ts
// server/reviews.ts
export const PinSchema = z.object({ page: z.number().int().min(1), x: z.number().min(0).max(1), y: z.number().min(0).max(1), note: z.string().trim().min(1).max(500) });
export const SegmentSchema = z.object({ id: z.string(), source: z.enum(['speech', 'typed']), originalText: z.string().max(5000), text: z.string().max(5000), startedAt: z.number(), endedAt: z.number() });
export const SubmitReviewSchema = z.object({ pins: z.array(PinSchema).min(3).max(50), segments: z.array(SegmentSchema).min(1).max(200), summary: z.string().trim().max(1000), highPotential: z.boolean() });
export type SubmitReviewInput = z.infer<typeof SubmitReviewSchema>;
export async function submitReview(reviewerId: string, ticketId: string, input: SubmitReviewInput, now?: Date): Promise<Result<{ connectionId: string | null }>>;
// error codes: invalid_pins, invalid_transcript (message = joined validator errors), not_assigned, too_late, already_submitted
export type ReviewerTicketView = { id: string; mode: 'general'|'specialized'; companyName: string | null; industryLabel: string | null; roleWeights: { label: string; weight: number }[];
  express: boolean; expressDeadline: string | null; hardDeadline: string; claimExpiresAt: string | null; coverLetterText: string | null; studentDomain: string | null; resumeId: string; status: TicketStatus; isV2: boolean };
export async function getReviewerTicket(reviewerId: string, ticketId: string): Promise<ReviewerTicketView | null>; // only when reviewer_id = reviewerId
export type ReviewResult = { pins: { id: string; page: number; x: number; y: number; note: string }[]; segments: Segment[]; finalText: string; summary: string; highPotential: boolean; submittedAt: string; speechWordCount: number; typedWordCount: number };
export async function getReviewResult(userId: string, ticketId: string): Promise<ReviewResult | null>; // applicant or reviewer of the ticket
```
**`submitReview` algorithm:**
1. Parse with `SubmitReviewSchema` (pins error → `invalid_pins`, "Drop at least 3 pin notes on the resume.").
2. `validateTranscript(segments)`; not ok → `invalid_transcript`.
3. Load ticket; `reviewer_id !== reviewerId` → `not_assigned`; status `completed`/`submitted` → `already_submitted`; `!canSubmit(ticket, now)` → `too_late`.
4. Conditional update `status='submitted', submitted_at=now where id and reviewer_id and status='claimed'` — 0 rows → `too_late` (lost race with the SLA worker).
5. Insert pins, transcript (`speech_word_count`, `typed_word_count`, `speech_duration_ms`, `final_text`), review (`summary`, `high_potential`).
6. If `isExpressLate(ticket, now)` → `getPayments().refund({ paymentIntentId, amountCents: EXPRESS_REFUND_CENTS })`, `refunded_cents += 1000`, `reviewer_payout_cents -= 1000`.
7. Update reviewer `avg_turnaround_minutes` = round(old == null ? m : 0.75*old + 0.25*m) where m = minutes from `paid_at` to `now`.
8. `payoutForTicket(ticketId)`; set `status='completed'`.
9. If `highPotential` → insert `connections(ticket_id, applicant_id, reviewer_id)`; email applicant subject `A reviewer wants to connect with you`.
10. Email applicant subject `Your CampusCue review is ready` with link `${appUrl()}/applicant/reviews/${id}`. `broadcastQueueChanged()`.

**UI:**
- `PdfCanvas` props `{ url: string; pins: { id: string; page: number; x: number; y: number; note?: string }[]; onAddPin?: (p: { page: number; x: number; y: number }) => void; activePinId?: string; onSelectPin?: (id: string) => void }`. Renders each page (pdfjs) into `data-testid="pdf-page-{n}"`; clicks (when `onAddPin` given) compute normalized x/y within the page box; pins render as numbered circles `data-testid="pin-marker"` at `left: x*100%`, `top: y*100%`.
- `PinList`: numbered list of pins; for the newly added pin show textarea `Pin note` + `Save pin`; each saved pin shows note + `Delete pin`.
- `DictationStudio` props `{ segments: Segment[]; onChange: (s: Segment[]) => void }`:
  - If `!isSpeechSupported(window)` → only `data-testid="speech-unsupported"`: "The review canvas requires Chrome, Edge, or Safari for dictation."
  - Buttons `Start dictation` / `Stop dictation`; listening indicator; interim text in `data-testid="interim-text"`.
  - Final events append `makeSpeechSegment(text, startedAt, endedAt)`.
  - Each segment is a textarea `aria-label="Segment {n}"` (typed segments labelled `Typed note {n}`); `onPaste`/`onDrop` `preventDefault()` and show `role="status"` "Pasting is disabled — dictate your feedback."; edits update `text` only.
  - Button `Add typed note` appends `makeTypedSegment('', Date.now())`.
  - Stats `data-testid="transcript-stats"`: `Spoken words: {speechWords}/75 · Typed: {pct}% (max 30%)`; live validator errors list `data-testid="transcript-errors"`.
  - Privacy note: "Audio is handled by your browser's speech service. CampusCue never records or stores audio — only the text transcript."
  - Calls `engine.dispose()` on unmount.
- `ReviewCanvas` (client) composes: header (`ScopeBadge`, role weights, `EXPRESS`, `Verified Student` pill, `Countdown` to the claim/hard deadline), cover-letter panel (if any) titled `Cover letter / cold DM to audit`, `PdfCanvas` + `PinList`, `DictationStudio`, textarea `Summary (optional)`, checkbox `High Potential Candidate — Request Connection`, button `Submit review` (disabled until ≥3 saved pins and the transcript validates; helper text lists what's missing), server errors in `role="alert"`. On success → `/reviewer?submitted=1` with toast `Review submitted`.
- Page `/reviewer/review/[ticketId]`: `requireReviewer()`; `getReviewerTicket`; null → heading `This review isn't assigned to you`; status `completed` → read-only view of the submitted review; else `ReviewCanvas` with signed URL from `getResumeSignedUrl`.

- [ ] **Step 1: Failing integration tests `tests/integration/reviews.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket } from './helpers';
import { claimTicket } from '@/server/matching';
import { submitReview } from '@/server/reviews';
import { makeSpeechSegment, makeTypedSegment } from '@/lib/dictation/transcript';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(() => { setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const goodSegments = () => [makeSpeechSegment(words(40), 0, 16000), makeSpeechSegment(words(40), 16000, 32000)];
const pins = [{ page: 1, x: 0.2, y: 0.2, note: 'Quantify this' }, { page: 1, x: 0.4, y: 0.5, note: 'Lead with impact' }, { page: 1, x: 0.6, y: 0.8, note: 'Cut this line' }];

async function claimed(opts: { express?: boolean; paidAt?: Date } = {}) {
  const app = await createUser(); const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_r' });
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test', express: opts.express, paidAt: opts.paidAt });
  expect((await claimTicket(r.id, t, opts.paidAt)).ok).toBe(true);
  return { app, r, t };
}

describe('submitReview', () => {
  it('stores pins + transcript, completes the ticket, and pays the reviewer', async () => {
    const { r, t } = await claimed();
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: 'Solid', highPotential: false });
    expect(res).toEqual({ ok: true, data: { connectionId: null } });
    const row = await admin().from('tickets').select('status, payout_status').eq('id', t).single();
    expect(row.data).toEqual({ status: 'completed', payout_status: 'transferred' });
    expect((await admin().from('review_pins').select('id').eq('ticket_id', t)).data).toHaveLength(3);
    const tr = await admin().from('review_transcripts').select('speech_word_count, typed_word_count').eq('ticket_id', t).single();
    expect(tr.data).toEqual({ speech_word_count: 80, typed_word_count: 0 });
    expect((fakeCalls.find(c => c.op === 'transfer')!.args as any).amountCents).toBe(1200);
  });
  it('rejects fewer than 3 pins, typed-only transcripts, and other reviewers', async () => {
    const { r, t } = await claimed();
    expect(await submitReview(r.id, t, { pins: pins.slice(0, 2), segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'invalid_pins' } });
    expect(await submitReview(r.id, t, { pins, segments: [makeTypedSegment(words(120), 0)], summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'invalid_transcript' } });
    const other = await makeReviewer({});
    expect(await submitReview(other.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'not_assigned' } });
  });
  it('refunds the express fee when late and reduces payout', async () => {
    const paidAt = new Date(Date.now() - 30 * 3600_000);
    const { r, t } = await claimed({ express: true, paidAt });
    // claim window from paidAt is 12h, already passed — re-claim timing irrelevant for submit; hard deadline still ahead
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(res.ok).toBe(true);
    expect((fakeCalls.find(c => c.op === 'refund')!.args as any).amountCents).toBe(1000);
    const row = await admin().from('tickets').select('refunded_cents, reviewer_payout_cents').eq('id', t).single();
    expect(row.data).toEqual({ refunded_cents: 1000, reviewer_payout_cents: 1200 });
  });
  it('creates a pending connection for high-potential candidates', async () => {
    const { app, r, t } = await claimed();
    const res: any = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: true });
    const c = await admin().from('connections').select('*').eq('id', res.data.connectionId).single();
    expect(c.data).toMatchObject({ applicant_id: app.id, reviewer_id: r.id, status: 'pending' });
  });
  it('rejects double submission', async () => {
    const { r, t } = await claimed();
    await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'already_submitted' } });
  });
});
```
- [ ] **Step 2:** FAIL → implement `reviews.ts` → PASS.
- [ ] **Step 3:** Build the UI components and page.
- [ ] **Step 4: E2E `tests/e2e/review-canvas.spec.ts`:**
```ts
import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { becomeReviewer, orderReview } from './helpers/flows';
import { installMockSpeech, removeSpeechSupport, dictate } from './helpers/mock-speech';

test('reviewer pins, dictates, cannot paste, and submits', async ({ browser }) => {
  const rc = await browser.newContext(); const rp = await rc.newPage(); await installMockSpeech(rp);
  await signUpAndConfirm(rp, { fullName: 'Riley Reviewer', email: `rr.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(rp, { workEmail: `rr.${Date.now()}@globex.test`, tags: ['Tech/Software', 'Backend SWE'] });
  const ac = await browser.newContext(); const ap = await ac.newPage();
  await signUpAndConfirm(ap, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  const ticketId = await orderReview(ap, { mode: 'general', company: 'Globex' });

  await rp.goto('/reviewer');
  await rp.locator(`[data-testid="queue-card"][data-ticket-id="${ticketId}"]`).getByRole('button', { name: 'Start review' }).click();
  const pageBox = rp.getByTestId('pdf-page-1');
  await expect(pageBox).toBeVisible();
  for (const [i, [x, y]] of [[0.3, 0.3], [0.5, 0.5], [0.7, 0.7]].entries()) {
    const b = (await pageBox.boundingBox())!;
    await rp.mouse.click(b.x + b.width * x, b.y + b.height * y);
    await rp.getByLabel('Pin note').fill(`Note ${i + 1}: quantify impact`);
    await rp.getByRole('button', { name: 'Save pin' }).click();
  }
  await expect(rp.getByTestId('pin-marker')).toHaveCount(3);
  await expect(rp.getByRole('button', { name: 'Submit review' })).toBeDisabled();
  await rp.getByRole('button', { name: 'Start dictation' }).click();
  await dictate(rp);
  await rp.getByRole('button', { name: 'Stop dictation' }).click();
  await expect(rp.getByTestId('transcript-stats')).toContainText('Spoken words: 90/75');
  // paste is blocked
  await rp.getByLabel('Segment 1').focus();
  await rp.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'AI slop'); document.activeElement!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  await expect(rp.getByRole('status')).toContainText('Pasting is disabled');
  await expect(rp.getByLabel('Segment 1')).not.toHaveValue(/AI slop/);
  await rp.getByLabel('High Potential Candidate — Request Connection').check();
  await rp.getByRole('button', { name: 'Submit review' }).click();
  await expect(rp).toHaveURL(/\/reviewer\?submitted=1/);
});

test('unsupported browsers see the dictation notice', async ({ page }) => {
  await removeSpeechSupport(page);
  await signUpAndConfirm(page, { fullName: 'Ff User', email: `ff.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(page, { workEmail: `ff.${Date.now()}@acme.test`, tags: ['Backend SWE'] });
  await page.goto('/reviewer/dictation-check');
  await expect(page.getByTestId('speech-unsupported')).toContainText('requires Chrome, Edge, or Safari');
});
```
Add a small page `/reviewer/dictation-check` (heading `Dictation check`) that renders `DictationStudio` standalone so reviewers can test their mic before claiming; link it from the reviewer dashboard ("Test your microphone").
- [ ] **Step 5:** All checks green. Commit & push: `feat(review): canvas with pins, mandatory dictation, submission and payouts`.

---

### Task 18: SLA worker (reassign, refunds, cleanup)

**Files:**
- Create: `src/server/sla-worker.ts`, `src/app/api/cron/sla/route.ts`, `scripts/worker.ts`
- Test: `tests/integration/sla.test.ts`

**Interfaces:**
```ts
export type SweepReport = { released: string[]; refunded: string[]; cancelled: string[]; errors: { ticketId: string; message: string }[] };
export async function runSlaSweep(now?: Date): Promise<SweepReport>;
```
**Behavior:** load tickets with status in (`draft`,`pending_payment`,`queued`,`claimed`); for each compute `nextSlaAction`:
- `release_claim` → conditional update (`where status='claimed' and reviewer_id = <old>`) to `status='queued', reviewer_id=null, claimed_at=null, claim_expires_at=null, reassign_count=reassign_count+1`; then `autoAssign` (excluding nobody — the previous reviewer may legitimately re-claim) and `broadcastQueueChanged()`.
- `refund_full` → conditional update (`where status in ('queued','claimed')`) to `status='refunded', refunded_cents=price_cents`; if `price_cents - previous refunded_cents > 0` and a payment intent exists → `refund({ paymentIntentId, amountCents })`; for a V2 child (price 0) set the parent's `v2_token_used=false` so the applicant can retry; email applicant `Your CampusCue review was refunded`. Refund API errors go into `errors` (the ticket stays `refunded`, error logged with `console.error` for manual follow-up).
- `cancel_unpaid` → `status='cancelled'`.
**Route** `POST|GET /api/cron/sla`: requires `Authorization: Bearer <CRON_SECRET>` (401); `?now=<ISO>` honored only when `allowTestClock()`; returns the report JSON.
**`scripts/worker.ts`:** loads `.env.local` via dotenv; every 60 s `fetch(APP_URL + '/api/cron/sla', { method: 'POST', headers: { Authorization: 'Bearer ' + CRON_SECRET } })`; logs `[sla] released=n refunded=n cancelled=n errors=n`; on fetch error logs `[sla] app not reachable yet` and keeps looping; runs once immediately at start.

- [ ] **Step 1: Failing tests `tests/integration/sla.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, makeResume } from './helpers';
import { claimTicket } from '@/server/matching';
import { runSlaSweep } from '@/server/sla-worker';
import { submitReview } from '@/server/reviews';
import { makeSpeechSegment } from '@/lib/dictation/transcript';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(() => { setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });
const H = 3600_000;

describe('SLA sweep', () => {
  it('releases an expired claim once, then lets the reviewer keep it until the hard deadline', async () => {
    const app = await createUser(); const r = await makeReviewer({ companyDomain: 'globex.test' });
    const paidAt = new Date(Date.now() - H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt });
    await claimTicket(r.id, t, paidAt);
    const r1 = await runSlaSweep(new Date(paidAt.getTime() + 13 * H));
    expect(r1.released).toContain(t);
    expect((await admin().from('tickets').select('status, reassign_count').eq('id', t).single()).data).toEqual({ status: 'queued', reassign_count: 1 });
    await claimTicket(r.id, t, new Date(paidAt.getTime() + 14 * H));
    const r2 = await runSlaSweep(new Date(paidAt.getTime() + 30 * H));
    expect(r2.released).not.toContain(t);
    expect((await admin().from('tickets').select('status').eq('id', t).single()).data?.status).toBe('claimed');
  });
  it('fully refunds past the hard deadline exactly once, and blocks late submission', async () => {
    const app = await createUser(); const r = await makeReviewer({ companyDomain: 'globex.test' });
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt, express: true });
    await claimTicket(r.id, t, paidAt);
    const later = new Date(paidAt.getTime() + 49 * H);
    expect((await runSlaSweep(later)).refunded).toContain(t);
    await runSlaSweep(later);
    const refunds = fakeCalls.filter(c => c.op === 'refund');
    expect(refunds).toHaveLength(1); expect((refunds[0].args as any).amountCents).toBe(2500);
    const segs = [makeSpeechSegment(Array(80).fill('w').join(' '), 0, 32000)];
    const pins = [1, 2, 3].map(i => ({ page: 1, x: 0.1 * i, y: 0.1 * i, note: 'n' }));
    expect(await submitReview(r.id, t, { pins, segments: segs, summary: '', highPotential: false }, later)).toMatchObject({ ok: false });
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(0);
  });
  it('refunds unclaimed queued tickets and cancels stale unpaid drafts', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    const resumeId = await makeResume(app.id);
    const d = (await admin().from('tickets').insert({ applicant_id: app.id, resume_id: resumeId, mode: 'general', status: 'pending_payment', created_at: new Date(Date.now() - 25 * H).toISOString() }).select('id').single()).data!.id;
    const rep = await runSlaSweep(new Date());
    expect(rep.refunded).toContain(t); expect(rep.cancelled).toContain(d);
  });
});
```
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit & push: `feat(sla): sweep worker for reassignment, refunds, and cleanup`.

---

## Phase 7 — Results, V2, connections

### Task 19: Applicant review results + V2 re-review

**Files:**
- Create: `src/components/ReviewResultView.tsx`, `src/components/TranscriptView.tsx`, `src/app/applicant/reviews/[id]/v2/page.tsx`
- Modify: `src/app/applicant/reviews/[id]/page.tsx`, `src/server/tickets.ts` (add `createV2Ticket`), `src/app/actions/tickets.ts`
- Test: `tests/integration/v2.test.ts`

**Interfaces:**
```ts
export async function createV2Ticket(userId: string, parentTicketId: string, resumeId: string, now?: Date): Promise<Result<{ ticketId: string }>>;
// parent owned by user, status 'completed', v2_token true, v2_token_used false (codes: not_found, not_eligible); resume owned by user (resume_not_found).
// Insert child: status 'queued', parent_ticket_id, mode/company_id/industry_tag_id/role_weights copied, direct_reviewer_id = parent.reviewer_id,
//   express false, cover_letter_text null, v2_token false, price/fee 0, reviewer_payout_cents = V2_CHILD_PAYOUT_CENTS, paid_at now, deadlines (non-express),
//   stripe_payment_intent_id = parent's. Conditional update parent `v2_token_used=true where v2_token_used=false` first (0 rows → not_eligible).
//   Then autoAssign, broadcast, email reviewer (getUserEmail(parent.reviewer_id)) subject `A V2 revision is waiting for you`.
```
- Ticket page (completed): `ReviewResultView` shows `PdfCanvas` read-only with pins, numbered notes list (`data-testid="result-pin"`), `TranscriptView` (`data-testid="transcript"`; speech text normal, typed edits shown with a subtle "typed edit" style and a legend "Dictated by your reviewer · typed edits marked"), summary, reviewer alias, and a `Download redacted preview` link. Refunded: banner `Refunded {amount} — no reviewer completed this in time.` Express partial refund: line `Express fee refunded ($10.00) — review arrived after 24h.`
- V2: when eligible show button-link `Submit revised draft (V2)` → `/applicant/reviews/[id]/v2`: heading `Submit your revised draft`, select `Revised resume` of the user's resumes, link `Upload a new resume` (`returnTo` this page), button `Send to the same reviewer` → `createV2Ticket` → redirect to the child's page. Child ticket pages show `V2 of <link to parent>`.

- [ ] **Step 1: Failing test `tests/integration/v2.test.ts`:**
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, makeResume } from './helpers';
import { createV2Ticket } from '@/server/tickets';
import { getReviewerQueue } from '@/server/matching';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments } from '@/server/payments/fake';
beforeEach(() => setPaymentsForTesting(createFakePayments()));

describe('V2 re-review', () => {
  it('creates a child ticket locked to the same reviewer, once', async () => {
    const app = await createUser(); const r = await makeReviewer({}); const other = await makeReviewer({});
    const parent = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    await admin().from('tickets').update({ status: 'completed', reviewer_id: r.id, v2_token: true }).eq('id', parent);
    const resume2 = await makeResume(app.id);
    const res: any = await createV2Ticket(app.id, parent, resume2);
    expect(res.ok).toBe(true);
    const child = (await admin().from('tickets').select('*').eq('id', res.data.ticketId).single()).data!;
    expect(child).toMatchObject({ status: 'queued', direct_reviewer_id: r.id, price_cents: 0, reviewer_payout_cents: 400, parent_ticket_id: parent });
    expect((await getReviewerQueue(r.id)).find(q => q.ticketId === child.id)?.isV2).toBe(true);
    expect((await getReviewerQueue(other.id)).map(q => q.ticketId)).not.toContain(child.id);
    expect(await createV2Ticket(app.id, parent, resume2)).toMatchObject({ ok: false, error: { code: 'not_eligible' } });
  });
  it('rejects tickets without a V2 token or not owned by the user', async () => {
    const app = await createUser(); const stranger = await createUser();
    const parent = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    await admin().from('tickets').update({ status: 'completed' }).eq('id', parent);
    expect(await createV2Ticket(app.id, parent, await makeResume(app.id))).toMatchObject({ ok: false, error: { code: 'not_eligible' } });
    expect(await createV2Ticket(stranger.id, parent, await makeResume(stranger.id))).toMatchObject({ ok: false, error: { code: 'not_found' } });
  });
});
```
- [ ] **Step 2:** FAIL → implement → PASS. Build UI.
- [ ] **Step 3:** Commit & push: `feat(applicant): review results view and V2 re-review`.

---

### Task 20: Connections, bi-directional unmasking, chat

**Files:**
- Create: `supabase/migrations/0003_identity.sql`, `src/server/connections.ts`, `src/app/actions/connections.ts`, `src/app/connections/page.tsx`, `src/app/connections/[id]/page.tsx`, `src/components/ChatPanel.tsx`
- Test: `tests/integration/connections.test.ts`

**SQL `0003_identity.sql`:**
```sql
create or replace function public.get_counterpart_identity(p_connection uuid)
returns table (full_name text, email text, company_name text, student_domain text, counterpart_role text)
language plpgsql stable security definer set search_path = public as $$
declare c public.connections;
begin
  select * into c from public.connections where id = p_connection;
  if not found or c.status <> 'accepted' or auth.uid() not in (c.applicant_id, c.reviewer_id) then return; end if;
  if auth.uid() = c.applicant_id then
    return query select p.full_name, u.email::text, co.name, null::text, 'reviewer'::text
      from public.profiles p join auth.users u on u.id = p.id
      join public.reviewer_profiles r on r.user_id = p.id join public.companies co on co.id = r.company_id
      where p.id = c.reviewer_id;
  else
    return query select p.full_name, u.email::text, null::text,
      case when p.student_verified_at is not null then p.student_domain end, 'applicant'::text
      from public.profiles p join auth.users u on u.id = p.id where p.id = c.applicant_id;
  end if;
end $$;
revoke all on function public.get_counterpart_identity(uuid) from public, anon;
grant execute on function public.get_counterpart_identity(uuid) to authenticated;

alter publication supabase_realtime add table public.messages;
```
**Interfaces:**
```ts
export type ConnectionSummary = { id: string; ticketId: string; status: 'pending' | 'accepted' | 'declined'; role: 'applicant' | 'reviewer'; reviewerAlias: string; companyName: string; createdAt: string };
export async function listConnections(userId: string): Promise<ConnectionSummary[]>;
export async function respondToConnection(userId: string, connectionId: string, accept: boolean, now?: Date): Promise<Result<void>>; // only the applicant, only when pending (codes: not_found, forbidden, bad_state); email reviewer on accept: `Your connection request was accepted`
// identity + messages use the USER-scoped client (RLS/RPC enforce access):
export async function getCounterpartIdentity(client: SupabaseClient, connectionId: string): Promise<{ fullName: string; email: string; companyName: string | null; studentDomain: string | null; role: 'applicant'|'reviewer' } | null>;
export async function sendMessage(client: SupabaseClient, userId: string, connectionId: string, body: string): Promise<Result<void>>; // trims, 1–2000 chars (code invalid_message); RLS failure → forbidden
```
- `/connections`: heading `Connections`; applicant rows for pending requests: "Reviewer #A7F2 at Acme Corp flagged you as a high-potential candidate" with buttons `Accept` / `Decline`; other rows show status `Pending` / `Declined` / `Connected` with link `Open chat` when accepted. Copy: "Accepting reveals your name and email to this reviewer, and theirs to you. Referrals are optional and never paid."
- `/connections/[id]`: `data-testid="counterpart-identity"` card (name, email, company or `Verified Student · domain`); `ChatPanel` (client): messages `data-testid="chat-message"`, textarea `Message`, button `Send`; Realtime `postgres_changes` INSERT on `messages` filtered `connection_id=eq.<id>`; fallback refresh after own send. Not accepted → heading `This connection isn't active`.
- Header shows a count badge on `Connections` for pending requests (applicant).

- [ ] **Step 1: Failing tests `tests/integration/connections.test.ts`:**
```ts
import { describe, it, expect } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket } from './helpers';
import { respondToConnection, getCounterpartIdentity, sendMessage } from '@/server/connections';

async function pending() {
  const app = await createUser({ fullName: 'Jordan Rivera' }); const r = await makeReviewer({});
  await admin().from('profiles').update({ full_name: 'Riley Reviewer' }).eq('id', r.id);
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
  await admin().from('tickets').update({ status: 'completed', reviewer_id: r.id }).eq('id', t);
  const c = (await admin().from('connections').insert({ ticket_id: t, applicant_id: app.id, reviewer_id: r.id }).select('id').single()).data!.id;
  return { app, r, c };
}
describe('connections', () => {
  it('hides identities and blocks chat until the applicant accepts', async () => {
    const { app, r, c } = await pending();
    expect(await getCounterpartIdentity(r.client, c)).toBeNull();
    expect((await sendMessage(r.client, r.id, c, 'hi')).ok).toBe(false);
    expect(await respondToConnection(r.id, c, true)).toMatchObject({ ok: false, error: { code: 'forbidden' } });
    expect((await respondToConnection(app.id, c, true)).ok).toBe(true);
    expect(await getCounterpartIdentity(r.client, c)).toMatchObject({ fullName: 'Jordan Rivera', email: app.email, role: 'applicant' });
    expect(await getCounterpartIdentity(app.client, c)).toMatchObject({ fullName: 'Riley Reviewer', companyName: 'Acme Corp', role: 'reviewer' });
    expect((await sendMessage(r.client, r.id, c, 'Happy to refer you')).ok).toBe(true);
    const msgs = await app.client.from('messages').select('body').eq('connection_id', c);
    expect(msgs.data?.map(m => m.body)).toEqual(['Happy to refer you']);
  });
  it('keeps third parties out', async () => {
    const { app, c } = await pending();
    await respondToConnection(app.id, c, true);
    const stranger = await createUser();
    expect(await getCounterpartIdentity(stranger.client, c)).toBeNull();
    expect((await stranger.client.from('messages').select('*').eq('connection_id', c)).data).toEqual([]);
    expect((await sendMessage(stranger.client, stranger.id, c, 'hey')).ok).toBe(false);
  });
  it('decline reveals nothing and cannot be re-answered', async () => {
    const { app, r, c } = await pending();
    expect((await respondToConnection(app.id, c, false)).ok).toBe(true);
    expect(await getCounterpartIdentity(r.client, c)).toBeNull();
    expect(await respondToConnection(app.id, c, true)).toMatchObject({ ok: false, error: { code: 'bad_state' } });
  });
});
```
- [ ] **Step 2:** FAIL → migration + `npm run db:reset` → implement → PASS. Build UI. Re-run the whole integration suite.
- [ ] **Step 3:** Commit & push: `feat(connections): opt-in unmasking and realtime chat`.

---

## Phase 8 — End-to-end, docs, demo data

### Task 21: Golden-path E2E, Stripe E2E, demo seed, README

**Files:**
- Create: `tests/e2e/golden-path.spec.ts`, `tests/e2e/sla-refund.spec.ts`, `tests/e2e/stripe-checkout.spec.ts`, `scripts/seed-demo.ts`, `README.md`
- Modify: `tests/e2e/helpers/flows.ts` as needed

- [ ] **Step 1: `tests/e2e/golden-path.spec.ts`** — one test covering the whole loop with two contexts:
  1. Reviewer (mock speech installed) signs up with a gmail address, verifies `@acme.test` via OTP, tags `Tech/Software`, `Backend SWE`, `DevOps`; goes to `/reviewer/payouts`, `Set up payouts` → fake onboarding → `Complete onboarding (test)` → `Payouts enabled`.
  2. Applicant signs up as `Jordan Rivera` (gmail), verifies `@stateu.edu` student email → badge visible.
  3. Applicant uploads the fixture (asserts ≥6 auto boxes), orders **Specialized** 80% Backend SWE / 20% DevOps at Acme Corp, industry Tech/Software, **Express**, **Cover letter** text "Hi, I'd love to join the infra team…", **V2 token** → total `$40.00` → fake checkout.
  4. Reviewer queue shows the card with `SPECIALIZED`, `EXPRESS`, `Verified Student · stateu.edu`, `Match` ≥ 50%, payout `$30.00` (1200+1000+800); `Start review`; cover letter panel visible; 3 pins; dictation via mock (≥75 words); High Potential checked; submit.
  5. Reviewer dashboard: `month-earnings` shows `$30.00`.
  6. Applicant ticket page: status `Completed`, 3 `result-pin`s, transcript contains `quantify`, V2 button visible.
  7. Applicant `/connections` → `Accept`; opens chat; sees reviewer name `Riley Reviewer` and `Acme Corp`; sends "Thanks so much!".
  8. Reviewer `/connections` → `Open chat` → sees `Jordan Rivera` and the applicant message (Realtime or reload), replies "Happy to refer you."; applicant sees the reply.
  9. Applicant submits V2 with the same resume → child ticket appears in the same reviewer's queue with `V2` pill and payout `$4.00`.
- [ ] **Step 2: `tests/e2e/sla-refund.spec.ts`:** applicant orders a General review at `Globex` (no Globex reviewers in this test's flow — create none); call `POST /api/cron/sla?now=<paid+49h ISO>` with the bearer secret via `page.request`; reload ticket page → `Refunded` badge and banner `Refunded $15.00`.
- [ ] **Step 3: `tests/e2e/stripe-checkout.spec.ts`:** `test.skip(process.env.E2E_PAYMENTS !== 'stripe', 'Set E2E_PAYMENTS=stripe with Stripe test keys and `npm run stripe:listen` running')`. Orders a General review, lands on `checkout.stripe.com`, fills test card `4242 4242 4242 4242`, any future expiry `12/34`, CVC `123`, ZIP `10001`, email if requested, pays, returns to the ticket page and waits (≤30 s, reloading) for `In queue`.
- [ ] **Step 4: `scripts/seed-demo.ts`:** idempotent; uses the admin client to create (if missing) confirmed demo accounts with credentials defined as constants at the top of the script and printed at the end of the run: `applicant@demo.test` (Jordan Demo, student-verified `stateu.edu`), `reviewer.acme@demo.test` (Acme Corp, tags Tech/Software + Backend SWE + DevOps, payouts enabled with `fake_acct_demo1`, auto-accept off), `reviewer.globex@demo.test` (Globex, Product Management + Growth Marketing). Demo password constant `DEMO_PASSWORD` in the script. Prints a table of the accounts.
- [ ] **Step 5: `README.md`:** what CampusCue is (2 paragraphs); prerequisites (Node 24, Docker Desktop running; optional Stripe CLI `brew install stripe/stripe-cli/stripe`); Quick start:
  ```
  npm install
  cp .env.example .env.local
  npm run db:start        # copy anon + service_role keys into .env.local
  npm run db:reset        # migrations + seed
  npm run seed:demo       # optional demo accounts
  npm run dev:all         # web + SLA worker on http://localhost:3000
  ```
  Mail catcher URL `http://127.0.0.1:54324` (confirmation and OTP emails land here); Supabase Studio `http://127.0.0.1:54323`. **"Adding your keys at the end"** section: exactly which env vars to set for Stripe (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` from `stripe listen` output, enable Connect in the Stripe dashboard test mode), then `npm run dev:all:stripe`; for production later: Supabase project URL/keys, Resend SMTP credentials, R2 note (S3-compatible storage swap), `HASH_PEPPER`, `CRON_SECRET` + Vercel Cron. Testing commands (`npm test`, `npm run test:e2e`, `E2E_PAYMENTS=stripe npm run test:e2e -- stripe-checkout`). Architecture overview and the privacy guarantees (redaction, hashing, zero audio) with links to the spec. Known limitations (from spec §15).
- [ ] **Step 6: Full verification:** `npm run db:reset && npm run typecheck && npm run lint && npm test && npm run test:e2e` — all green (stripe spec skipped). Fix anything red using superpowers:systematic-debugging.
- [ ] **Step 7:** Commit & push: `test(e2e): golden path, SLA refund, Stripe opt-in; docs and demo seed`.

---

### Task 22: Final whole-branch review and polish

- [ ] **Step 1:** Run a whole-branch code review (superpowers:requesting-code-review) against the spec, focusing on: RLS holes (any table readable/writable beyond spec), PII leakage (raw emails persisted or logged; applicant identity in reviewer-facing payloads), payment double-spend paths, SLA races, server actions missing auth checks.
- [ ] **Step 2:** Fix confirmed findings with tests first.
- [ ] **Step 3:** Manual smoke via the browser pane: `npm run dev:all`, sign in as the demo accounts, run the full loop by hand, check layout at 375 px width.
- [ ] **Step 4:** Final full verification command from Task 21 Step 6. Commit & push: `chore: final review fixes`.
