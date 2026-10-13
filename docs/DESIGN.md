# Vouch — Design Spec (Localhost v1)

**Date:** 2026-10-10
**Source:** "Vouch: Master Product Blueprint & Partner Pitch Document" (provided by the product owner)
**Goal:** Build the full Vouch marketplace end to end, running entirely on localhost, with real services in local/test mode so that public deployment later is mostly an env-var swap.

## 0. Decisions log

| Topic | Decision |
| --- | --- |
| External services | Local Supabase (Docker via `npx supabase`), Stripe **test mode** + Connect Express, Mailpit (local Supabase mail catcher) for email, Supabase Storage (S3-compatible, R2-swappable) |
| Sign-up | **Open to any email.** Optional "Verified Student" badge requires a separate `.edu` OTP verification |
| SLA miss | Reassign once, then auto-refund. Express-only miss refunds only the $10 Express fee |
| Dictation | Dictation is **mandatory** for authenticity; typing allowed only for edits, with caps and server checks |
| Architecture | Single Next.js full-stack app + local Supabase; business logic in TypeScript server code; matching score in a Postgres function |

## 1. Architecture

- **App:** Next.js 16 (App Router), TypeScript (strict), Tailwind CSS, Framer Motion. Business logic in server actions and route handlers under `src/server/`.
- **Supabase (local):**
  - Postgres with Row-Level Security (RLS) enabled on **every** table.
  - Auth: email + password; confirmation emails delivered to the local Mailpit inbox (`http://127.0.0.1:54324`).
  - Realtime: reviewer queue updates and chat messages.
  - Storage: private bucket `resumes` holding **redacted** PDFs only.
- **Payments:** Stripe test mode. Checkout Sessions charge the platform; Transfers to Connect Express accounts pay reviewers. Webhooks forwarded by `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- **SLA worker:** route `POST /api/cron/sla` (protected by `CRON_SECRET`). Locally, `npm run worker` calls it every 60s. In production this becomes a Vercel Cron. (Not `pg_cron`, because refunds call the Stripe API.)
- **Dev orchestration:** `npm run dev:all` runs Next dev server, worker, and Stripe listener concurrently. `npm run db:reset` applies migrations + seed.
- **Config:** all secrets/URLs from `.env.local` (template in `.env.example`): Supabase URL/keys, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `HASH_PEPPER`, `CRON_SECRET`, `APP_URL`, SMTP settings (Mailpit locally).

### Code layout

```
src/
  app/                    # routes (applicant/*, reviewer/*, auth/*, api/*)
  components/             # UI (ModeToggle, RedactionStudio, PdfCanvas, DictationStudio, ...)
  lib/
    redaction/            # pii-detect.ts, burn.ts (client-side, pure where possible)
    dictation/            # speech-engine.ts (wrapper + mock), transcript.ts (validator, shared client/server)
    pricing.ts            # price/fee/payout calculation (pure)
    sla.ts                # deadline + state transitions (pure)
    hashing.ts            # SHA-256 pepper hashing (server)
  server/
    verification.ts       # OTP issue/confirm, inbound webhook handling
    tickets.ts            # create, claim, submit, reassign, refund
    payments/             # PaymentsProvider interface, stripe.ts, fake.ts (tests only)
    matching.ts           # calls match_score SQL, auto-accept
supabase/
  migrations/             # schema, RLS, functions
  seed.sql                # companies, tags, demo users
tests/
  unit/  integration/  e2e/
```

## 2. Accounts, modes & verification

- **Sign-up:** any email + password + full name. Email confirmation required (via Mailpit locally).
- **Mode toggle:** header switch `[ Applicant Mode ] <-> [ Reviewer Mode ]`. Stored in `profiles.active_mode`. Reviewer Mode is gated: if the user has no verified reviewer profile, the toggle leads to the reviewer verification page.
- **Verification engine (shared):** one mechanism, two purposes: `student` (must be a `.edu` domain) and `work` (must be a domain present in the seeded `companies` table; adding companies via UI is out of scope for v1).
  - **Method A: Outbound OTP.** User enters email → server generates a 6-digit code, stores `sha256(code)` + domain + expiry (10 min) + attempts (max 5), sends code via SMTP. Raw email is used only in-memory to send, then discarded.
  - **Method B: Inbound webhook.** Server issues a unique alias token (e.g. `verify+<token>@inbound.vouch.local`). User emails it from their work/student address. `POST /api/verify/inbound` accepts parsed-email JSON (Postmark-inbound-like shape: `From`, `To`, headers incl. SPF/DKIM pass flags), matches the token, checks the sender domain and auth results. Localhost cannot receive mail, so this is exercised by `scripts/simulate-inbound.ts` and tests.
  - On success: store `email_hash = sha256(HASH_PEPPER + lower(email))` (unique per purpose, so one email cannot verify two accounts) and the domain. Raw email discarded.
- **Verified Student badge:** set `profiles.student_verified_at` + `student_domain` (e.g. `stateu.edu`). The badge (with school domain) appears on tickets shown to reviewers. Not required to submit tickets.
- **Reviewer profile:** created on successful `work` verification with `company_id` from domain. Gets an alias like `Reviewer #A7F2`.

## 3. Data model (Postgres)

All tables have RLS. `auth.uid()` is the caller.

- `profiles(id pk → auth.users, full_name, handle, active_mode, student_verified_at, student_domain, student_email_hash unique, created_at)`
- `companies(id, name, domain unique)`, seeded.
- `tags(id, slug unique, label, kind: 'industry'|'role')`, seeded.
- `reviewer_profiles(user_id pk, company_id, work_email_hash unique, alias unique, verified_at, status: 'active'|'vacation', auto_accept bool, max_slots int default 3, stripe_account_id, payouts_enabled bool, avg_turnaround_minutes)`
- `reviewer_tags(reviewer_id, tag_id, pk(reviewer_id, tag_id))`
- `email_verifications(id, user_id, purpose: 'student'|'work', method: 'otp'|'inbound', domain, code_hash, inbound_token, expires_at, attempts, consumed_at)`
- `resumes(id, owner_id, storage_path, page_count, created_at)`: redacted file only.
- `tickets(id, applicant_id, resume_id, parent_ticket_id, mode: 'general'|'specialized', company_id null=any, industry_tag_id, role_weights jsonb {tag_id: weight} summing to 100, direct_reviewer_id, express bool, cover_letter_text, v2_token bool, v2_token_used bool, status, reviewer_id, claimed_at, claim_expires_at, express_deadline, hard_deadline, reassign_count, price_cents, platform_fee_cents, reviewer_payout_cents, refunded_cents, stripe_checkout_session_id, stripe_payment_intent_id, stripe_transfer_id, payout_status: 'none'|'pending_payout'|'transferred', created_at, submitted_at)`
- `review_pins(id, ticket_id, page, x numeric 0..1, y numeric 0..1, note)`
- `review_transcripts(ticket_id pk, segments jsonb, speech_word_count, typed_word_count, speech_duration_ms, final_text)`
- `reviews(ticket_id pk, summary, high_potential bool, submitted_at)`
- `connections(id, ticket_id unique, applicant_id, reviewer_id, status: 'pending'|'accepted'|'declined', created_at, responded_at)`
- `messages(id, connection_id, sender_id, body, created_at)`

### Key RLS rules

- Applicant reads/writes own resumes and tickets.
- A reviewer can read a ticket's **public projection** (`queue_tickets` view/RPC) only if eligible; it includes mode, role weights, company, express, student badge, match score, and deadlines, and **no** applicant identity.
- Resume file access: only via server-generated signed URL (5 min) issued to the applicant or the **claimed** reviewer.
- `full_name` / emails of the counterpart: only via `get_counterpart_identity(connection_id)`, which returns data only when `connections.status = 'accepted'`.
- Messages: readable/insertable only by the two parties of an accepted connection.

## 4. Redaction pipeline (client-side)

1. **Parse:** PDF.js loads the file in-browser; `getTextContent()` yields text items with transforms → bounding boxes in page coordinates.
2. **Detect (`pii-detect.ts`, pure function on text items):**
   - Regex: emails, phone numbers (US + international formats), URLs, `linkedin.com/*`, `github.com/*`, personal domains, street addresses (number + street suffix), `City, ST 12345` patterns.
   - Name: fuzzy match (case-insensitive, token-based) against the applicant's profile `full_name`; plus heuristic: largest-font text run in the top 15% of page 1.
   - Output: list of `{page, x, y, w, h, reason}` boxes (padded).
3. **Redaction Studio:** renders pages with proposed boxes; applicant can delete, drag/resize, or draw new boxes. Must confirm before continuing.
4. **Burn (`burn.ts`):** each page rasterized via PDF.js at 2x scale to canvas → black rectangles painted → JPEG → new PDF assembled with pdf-lib (one image per page, original page size). Result has **no text layer, no links, no annotations, no metadata** (Title/Author/Producer explicitly cleared). Chosen over content-stream text removal because pdf-lib cannot reliably delete text operators.
5. **Upload:** only the burned PDF is uploaded (server action → Storage). **The original never leaves the browser.**
6. **Server verification:** on upload, server parses the PDF (pdf.js in Node) and rejects it if any text content or metadata is present, or size > 10 MB, or pages > 5.

Trade-off accepted: reviewers see an image-based PDF (not text-selectable); annotations are pin-based so this does not matter.

## 5. Matching

- **Eligibility (both modes):** reviewer verified, `status='active'`, active claimed tickets < `max_slots`, `user_id != applicant_id`, and if `company_id` set → same company.
- **General mode:** ticket appears in every eligible reviewer's queue. Claim is atomic: `UPDATE tickets SET status='claimed', reviewer_id=… WHERE id=… AND status='queued'` → first wins.
- **Specialized mode:** `match_score(ticket_id, reviewer_id)` SQL function:
  `S = 0.3·Sim_domain + 0.5·Σ(RoleWeight_i/100 × TagMatch_i) + 0.2·SLA_score`
  - `Sim_domain` = 1 if reviewer has the ticket's industry tag, else 0.
  - `TagMatch_i` = 1 if reviewer has role tag i, else 0.
  - `SLA_score` = `0.5·(1 − active/max_slots) + 0.5·clamp(1 − avg_turnaround_minutes/2880, 0, 1)` (new reviewers default to 0.5 turnaround component).
  - Ticket is visible to a reviewer only if they share ≥1 role tag and `S ≥ 0.5`. Queue shows `round(S×100)%`.
- **Auto-accept:** when a ticket becomes `queued`, the eligible reviewer with the highest score (general: highest SLA_score) who has `auto_accept = true` is assigned immediately.
- **Direct Alum Selection:** applicant browses anonymized reviewer cards (alias, company, tags, turnaround), picks one. Ticket is visible only to that reviewer (eligibility still applies; if they cannot take it within the claim window it follows SLA rules but is **not** rerouted to others; it is refunded).
- **V2 re-review:** child ticket locked to the parent's reviewer.

## 6. Pricing & payments

| Item | Price | Platform | Reviewer |
| --- | --- | --- | --- |
| Standard review (General or Specialized) | $15 | $3 | $12 |
| Direct Alum Selection (replaces Standard) | $25 | $5 | $20 |
| Priority Express add-on | +$10 | $0 | +$10 |
| Cover Letter / Cold DM audit add-on | +$10 | $2 | +$8 |
| V2 Re-Review token add-on | +$5 | $1 | +$4 |

- `pricing.ts` is the single source of truth (pure function `quote(options) → {price, fee, payout, lineItems}`); the V2 child ticket carries $0 price, and its payout ($4) is transferred on its submission.
- **Checkout:** server creates a Stripe Checkout Session (mode `payment`, line items from quote, `metadata.ticket_id`). Ticket status `pending_payment`. Webhook `checkout.session.completed` → status `queued`, deadlines set, matching runs. Webhook is idempotent (keyed on event id).
- **Escrow & payout:** on review submission, if reviewer `payouts_enabled` → `stripe.transfers.create({amount: payout, destination: stripe_account_id, transfer_group: ticket_id})`, `payout_status='transferred'`; else `pending_payout`, released when `account.updated` webhook reports `payouts_enabled`.
- **Connect onboarding:** reviewer clicks "Set up payouts" → Express account created → Account Link → returns to `/reviewer/payouts`.
- **Earnings:** sum of transferred + pending payouts for the current month.
- `PaymentsProvider` interface (`createCheckout`, `transfer`, `refund`, `createConnectAccount`, `onboardingLink`) with `stripe.ts` implementation; `fake.ts` used only in unit/integration tests.

## 7. SLA & ticket state machine

States: `draft → pending_payment → queued → claimed → submitted → completed`; side exits `refunded`, `cancelled` (unpaid drafts).

- On payment: `hard_deadline = paid_at + 48h`; if express: `express_deadline = paid_at + 24h`.
- On claim: `claim_expires_at = min(claimed_at + 12h, hard_deadline)`.
- Worker (every 60s), all transitions in pure `sla.ts` + persisted by `tickets.ts`:
  - `claimed` and `now > claim_expires_at` → if `reassign_count < 1`: back to `queued`, `reassign_count++`, reviewer cleared; else proceed to refund rule at hard deadline.
  - `queued`/`claimed` and `now > hard_deadline` → full refund (`refunds.create`), status `refunded`.
  - Express ticket submitted after `express_deadline` (but before hard deadline) → refund $10, reviewer payout reduced by $10.
- `submitted` → `completed` immediately after payout attempt (payout pending does not block applicant).
- Tests inject a clock (`now` parameter) to fast-forward time.

## 8. Reviewer experience

- **Verification page** (Method A or B).
- **Tag console:** pick one or more industry tags + role tags (self-declared; company is the verified part).
- **Queue dashboard:** verified tags, slots `n/3`, month earnings, list of tickets with scope badge (`GENERAL`/`SPECIALIZED`), role-weight bars, match %, express flag, Verified Student badge, countdown, "Start Review" (claims). Toggles: Auto-Accept, Vacation Mode. Live updates via Realtime.
- **Review canvas** (`/reviewer/review/[ticketId]`):
  - PDF.js renders the redacted PDF (signed URL). Click to drop a pin → note popover. **≥ 3 pins required.**
  - **Dictation Studio:**
    - Wraps `SpeechRecognition`/`webkitSpeechRecognition` (continuous, interim results). Each final result becomes a `speech` segment `{source:'speech', text, startedAt, endedAt}`.
    - Typed edits recorded as `typed` segments. Paste and drop are blocked (`onPaste`/`onDrop` prevented).
    - Raw audio is never accessed by app code (Web Speech API manages the mic internally); the recognizer is stopped and released on submit/unmount. No `MediaRecorder`, no audio upload.
    - Unsupported browser → blocking notice: "The review canvas requires Chrome, Edge, or Safari for dictation."
  - **Authenticity rules** (`transcript.ts`, run on client for UX and on server for enforcement):
    - `speech_word_count ≥ 75`
    - `typed_word_count ≤ 30%` of total words
    - Speech pace plausibility: total speech words / total speech segment duration ≤ 4 words/sec, and speech segments span ≥ 20 seconds overall.
  - Cover Letter audit (if purchased): a text area showing the applicant's cover letter; the reviewer's comments go into the same dictated transcript (no separate artifact).
  - Summary (optional short text), "High Potential Candidate — Request Connection" toggle, Submit.
- **Payouts page:** Connect onboarding status, earnings.

## 9. Applicant experience

- **My Resumes:** list of redacted resumes; upload new → Redaction Studio.
- **New Review wizard:** (1) choose/upload resume → redaction (2) Feedback Mode toggle: General | Specialized (3) target company (or "Any company / alumni pool"), industry tag; if Specialized → Role Balance sliders (add up to 3 role tags, weights auto-normalized to 100) (4) optional Direct Alum Selection (5) add-ons (Express, Cover Letter text, V2 token) (6) quote summary → Stripe Checkout.
- **Active Reviews:** status, scope badge, matched reviewer alias, privacy indicator, deadlines, "Download Redacted Preview".
- **Review result:** PDF canvas with pins, transcript (speech segments marked as dictated), summary. If V2 token: "Submit revised draft" → redaction → child ticket.
- **Connection requests:** accept/decline. Accepted → identities unlocked + chat.

## 10. Unmask & chat

- Submitting with `high_potential = true` creates `connections(status='pending')` and notifies the applicant (in-app + email).
- Accept → both see counterpart identity via `get_counterpart_identity` (applicant: reviewer's full name + company; reviewer: applicant's full name + account email + student badge domain). Chat opens at `/connections/[id]` with Realtime messages.
- Decline → reviewer sees "declined"; no identity revealed.
- Referral decoupling: no payment flows touch connections; UI copy states referrals are optional and unpaid.

## 11. Error handling

- Server actions return typed results `{ok: true, data} | {ok: false, error: {code, message}}`; UI shows toast/inline errors.
- Redaction failure (corrupt/encrypted PDF) → clear message, nothing uploaded.
- Stripe webhook: signature verified; idempotent by event id (`stripe_events` table); unknown events ignored.
- Claim race loser gets "Ticket already claimed".
- Speech engine errors (`no-speech`, `not-allowed`, `network`) surface in the studio with retry; mic permission denial explains how to enable.
- Verification: generic error on wrong code; lock after 5 attempts; expired codes rejected.

## 12. Testing strategy

- **Unit (Vitest):** `pii-detect`, `burn` (output has no text/metadata, verified by re-parsing), `pricing`, `transcript` validator, `sla` transitions, `hashing`, match-score parity (TS reference vs SQL).
- **Integration (Vitest vs local Supabase):** RLS isolation (reviewer cannot read unclaimed resume, applicant identity hidden pre-accept, messages only for parties), atomic claim race, webhook idempotency, SLA worker with fake payments provider + injected clock, verification OTP/inbound flows.
- **E2E (Playwright, Chromium, 2 browser contexts):**
  1. Sign up applicant + reviewer; confirm emails via the Mailpit API.
  2. Applicant verifies student email (OTP from Mailpit) → badge.
  3. Reviewer verifies work email (OTP), sets tags, onboards Connect (Stripe test onboarding or pre-seeded test connected account).
  4. Applicant uploads fixture resume → redaction auto-detects name/email/phone → burns → Specialized 80/20 → Express → Stripe Checkout with test card `4242 4242 4242 4242`.
  5. Ticket appears in reviewer queue with match %; reviewer claims, drops 3 pins, dictates via **mocked SpeechRecognition** (injected via `addInitScript`), marks High Potential, submits.
  6. Applicant sees pins + transcript; accepts connection; both exchange a chat message.
  7. Negative checks: paste blocked, < 75 speech words rejected, redacted PDF has no extractable text.
  - Separate E2E for SLA refund using a test-only clock override endpoint (enabled only when `NODE_ENV=test`).
- Verification-before-completion: every phase ends with `npm run typecheck && npm run lint && npm test` and the relevant E2E specs green.

## 13. Build phases

1. Foundation: Next.js scaffold, local Supabase, schema + RLS + seed, auth (sign-up/login/confirm), app shell with mode toggle.
2. Verification engine: OTP + inbound, student badge, reviewer profile + tags.
3. Redaction pipeline + resume upload.
4. Tickets, pricing, matching (SQL), queue dashboard, Direct Alum Selection.
5. Stripe: checkout, webhooks, Connect onboarding, transfers, refunds, SLA worker.
6. Review canvas: pins, Dictation Studio, authenticity validation, submission.
7. Review results, V2 re-review, connections, unmask, chat.
8. Full E2E suite + polish.

## 14. Out of scope (v1)

Admin console, reviewer ratings, adding new companies via UI, Deepgram fallback, pgvector, mobile-native apps, production deploy (Vercel/R2 config documented only).

## 15. Known risks

- Dictation authenticity checks run client-side for capture; server re-validates the segment log, but a determined user could forge segments. This is friction, not proof.
- Rasterized redaction increases PDF size (~200–500 KB/page) and removes text selectability.
- Inbound-email verification cannot be truly exercised on localhost; covered by simulation.
- Stripe Connect must be enabled on the user's Stripe test account for payouts.
- Web Speech API in Chrome sends audio to Google's speech service; "no audio stored by Vouch" is true, but audio does leave the device via the browser vendor. This will be stated in the reviewer privacy notice.
