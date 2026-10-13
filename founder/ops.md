# Vouch: operations

Date: 2026-10-13. Place: US, online, one pilot campus then two. Inputs: `idea.md`, `offer.md`, `numbers.json`, `cfo.md`, `board.md`, and the codebase (`src/`). Volume to run for: plan 1.56 orders a day, slow months 0.3 to 0.5 a day (estimates, `cfo-sources.md`). Rules differ by state and change; nothing here is legal or tax advice.

## Step 1: the daily cycle (two sides)

`[C]` = the applicant or reviewer sees this step.

**Applicant side**
1. `[C]` Applicant picks a company (only companies with an active reviewer are listed, kept by hand until the filter is built), uploads a resume, confirms the in-browser redaction, pays $19 (Stripe holds the charge).
2. The order goes to a reviewer at that company (or the one they picked on the $40 rung). Each reviewer has at most 3 open orders.
3. `[C]` Reviewer pins at least 3 comments and dictates feedback (turned into text in the browser), submits. Payout is released through Stripe Connect.
4. `[C]` Applicant gets the review. Revision Check: applicant sends the revised file, same reviewer looks again.
5. If 48h (24h Express) passes: one automatic reassignment, then an automatic refund (built: `src/server/sla-worker.ts`).
6. `[C]` If the applicant claims the quality guarantee within 3 days: the manual redo/refund routine (SOP 3).

**Reviewer side**
1. `[C]` Reviewer sees the employer checklist, then verifies with a work email (one-time code; the hash and domain are kept, the address discarded).
2. `[C]` Sets up Stripe Express payouts.
3. Founder checks their company is on the curated list and adds it to the live company list.
4. `[C]` Reviews come in; Vacation Mode pauses them.

**Founder, daily (two short blocks):** morning order check (15 min), evening order check and inbox (15 min). Weekly: payouts reconciliation and numbers (45 min), reviewer recruiting (2 to 3 h in term time).

## Step 2: suppliers (all online services; prices checked 2026-10-13)

| input | supplier | published price | terms / notes | in numbers.json? |
| --- | --- | --- | --- | --- |
| Card payments | [Stripe](https://stripe.com/pricing) | 2.9% + $0.30 per US card charge; no refund fee, but the original fee is not returned; $15 per dispute | Already integrated | yes, $0.85 |
| Reviewer payouts | [Stripe Connect](https://stripe.com/connect/pricing) | $2 per monthly active account, 0.25% + $0.25 per payout (platform handles pricing; the app uses Express accounts) | Billed to the platform monthly | yes, $0.29 + $0.80 per order (estimate of payout count and reviews per reviewer) |
| Hosting | [Vercel](https://vercel.com/pricing) | Pro $20/month; Hobby is for non-commercial use | Confirm whether one developer seat is included in the $20 | yes, $20 |
| Database and auth | [Supabase](https://supabase.com/pricing) | Free: 500 MB, 50,000 MAU, paused after 1 week of inactivity, 2 projects. Pro from $25/month | Pro gives fewer surprises for a paid product | yes, $25 |
| Email | [Resend](https://resend.com/pricing) | Free: 3,000/month, 100/day. Pro $20/month | Free fits the plan volume; watch the 100/day cap in launch week | yes, $0 |
| Domain | any registrar | about $12/year (brief, estimate) | see `brand.md` for names | yes, startup $12 |
| Terms and Privacy review | a lawyer, or a university law clinic if the campus has one | quote needed | Get two quotes; the $500 in numbers.json is an estimate | yes, startup $500 (estimate) |
| Printing | campus print shop or any online printer | quote needed | about $50 in the plan (estimate) | inside the $250 launch line |
| Bookkeeping | [Wave](https://www.waveapps.com/pricing) Starter | $0 (Pro $19/month) | Starter includes bookkeeping records; a spreadsheet also works at this volume | no cost added |
| Claim form | Google Forms (free with a Google account) or an email address | $0 | until an in-app "this review missed" button exists | no cost added |
| EIN | [IRS](https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number) | free ("for free" per the IRS page) | only if the founder registers a business entity or wants one for Stripe | no cost |

**No price differs from `numbers.json`,** because the CFO already used the published Stripe Connect fees. No re-run needed from this step. Open questions for quotes: legal review, printing, state business registration fee if the founder forms an LLC.

## Step 3: people

One person: the founder (unpaid student). Reviewers are independent users of the platform paid per review through Stripe, not staff. Whether that status holds, and how reviewer income is reported for tax, is a question for an accountant or lawyer.

| | term time (plan volume, ~1.5 orders a day) | slow month (~0.3 a day, summer) |
| --- | --- | --- |
| Order checks | 2 x 15 min daily | 1 x 15 min daily |
| Claims and support | about 1 h a week (estimate: 10% claims x ~11 orders a week) | under 30 min a week |
| Reviewer recruiting and verification | 2 to 3 h a week | 1 h a week (line up returning interns for fall) |
| Weekly close (Step 4, SOP 5) | 45 min | 30 min |
| **Total** | **about 7 to 8 h a week** (estimate) | **about 3 h a week** |

Cover for exams and travel: one trusted co-founder or friend with read access to the Supabase dashboard is not planned; until then, any absence over 24 hours means turning off new orders (see risk 4).

## Step 4: routines (SOPs)

### SOP 1: recruiting and verifying a reviewer

1. Find candidates: students back from internships first (39% sign-up in the reviewer panel), then early-career alumni (15%). Sources: recruiting clubs, the founder's classmates, club alumni lists. Target: 150 contacts over two campuses by fall of year 1 (estimate, `cfo-sources.md`).
2. Message (or say in person): what the work is, pay ($14 standard, $20 picked, plus add-ons), what Vouch stores (hash of work email and domain only), and the **employer-policy checklist** below. Never say "it's allowed" or "anonymous".
3. They verify with a work email from a domain on the curated list. If the domain is not on the list, add it only if the company is in the launch list and the domain is the company's own (check the company's official site).
4. They set up Stripe Express. Earnings are held until payouts are enabled (built).
5. Founder check (10 min): the company matches the list; role tags filled; first review is watched end to end by the founder (read it before the applicant sees it is not built; read it right after delivery instead and coach if needed).
6. Add the company to the live company list only when it has at least one reviewer with payouts enabled and Vacation Mode off.
7. Record in a sheet: alias, company, campus, date verified, first-review date, reviews this month, claims.

### SOP 2: daily order watch (morning and evening)

1. Open the Supabase dashboard (or the admin query saved there): orders open, hours left on each.
2. Any order with under 12 hours left and not started: message the reviewer through the app. Under 4 hours: expect the automatic reassignment; check another reviewer at that company is free.
3. Any company with no free reviewer: remove it from the live company list until one is free.
4. Read every review delivered since the last check (minutes each). If it fails the standard (fewer than 3 specific comments, nothing about the company or role), start SOP 3 before the applicant asks.
5. Inbox and claim form: answer within 12 hours.

### SOP 3: the manual redo / refund (the quality guarantee)

Promise (from `offer.md`): within 3 days of delivery, if the review has fewer than 3 comments specific to the resume, or nothing tied to the target company or role, or the applicant says in one line what was missing, a different verified reviewer redoes it free within 48 hours (same company when available); if no one can, a full refund. One claim per order. The original reviewer keeps their pay.

1. **Log** the claim (date, order ID, the applicant's one line) in the claims sheet. Reply within 12 hours with the brief-approved reply in `brand.md` (touchpoint 5). Do not ask the applicant to prove anything; the rule is generous on purpose.
2. **Check eligibility:** within 3 days of delivery; first claim on this order. If not eligible, explain kindly and offer the Revision Check instead.
3. **Find a second reviewer** at the same company, then the same industry, with an open slot. Message them with the order and the 48-hour deadline.
4. **Reassign** the order to them. There is no admin button yet: do it in the Supabase dashboard (a saved, tested SQL snippet that copies the order to the new reviewer and resets the deadline). Test the snippet on a test order before the pilot.
5. **Pay the second reviewer $14** through a Stripe transfer to their connected account (no new charge to the applicant).
6. If no second reviewer accepts within 24 hours: **refund $19 in full** in the Stripe dashboard. Tell the applicant the same day. Stripe keeps its fee; Vouch absorbs the cost (about $15 to $19 per claim; the reserve is $1.50 per order).
7. **Never contact the reviewer's employer.** Tell the first reviewer privately what was missing; pay is kept.
8. **Weekly:** claims rate. If above 15% in any 2 weeks, pause new reviewers' onboarding and fix the guidance before promoting further (`offer.md`).

### SOP 4: handling a complaint (any kind)

1. Reply within 12 hours, founder by name. Acknowledge, say what happens next and by when.
2. Quality: SOP 3. Late: confirm the automatic refund landed (Stripe dashboard). Privacy (e.g. something not redacted): remove the file from storage the same day, tell the applicant what was done, and log it as an incident.
3. A reviewer reports pressure for a referral: remind the applicant in writing that referrals are never sold or owed; repeat offenders lose access.
4. Never offer anything the plan has not priced (no extra free reviews beyond the guarantee).

### SOP 5: weekly close (Sunday)

1. Stripe: charges, refunds, transfers and payouts this week; Connect fees accrued; disputes (any dispute: respond in the dashboard).
2. Sheet: orders a day (7-day average) vs break-even 0.99; visitor-to-paid conversion; orders lost to "no reviewer"; claim rate; reviews per active reviewer (the $0.80 fee estimate assumes 2.5).
3. Reviewer supply: active reviewers by company; companies to add or remove.
4. Bookkeeping: record income and costs (Wave Starter or a spreadsheet).
5. Write three lines: what changed, what to change, who to recruit.

### Measuring the board's open questions (from day one)

- **Real review time:** the app records start and submit; report the median weekly.
- **Speech-capture failure rate across browsers:** log each dictation start that ends with no speech segment, by browser. Fallback: the app already has typed segments, capped at 30% of the transcript (`src/lib/dictation/transcript.ts`). If a browser fails often, show a "use Chrome or Safari" note before the reviewer starts, after testing which browsers actually work.

## Employer-policy checklist (the reviewer's one-page document)

This is a document to give reviewers. It is not legal advice, and Vouch cannot tell anyone what their employer allows.

**Look in your handbook, code of conduct or offer letter for:**
- [ ] Outside employment or "outside activities": is paid side work allowed, and does it need approval?
- [ ] Conflicts of interest: does reviewing resumes of people applying to your own employer count? Does it need to be disclosed?
- [ ] Use of company email or company name: is using your work email to verify where you work for an outside service allowed?
- [ ] Candidate contact or recruiting: are you allowed to give advice to candidates outside the official process? Are there rules on referrals?
- [ ] Confidential information: you must not share anything internal (interview questions, team plans, compensation).
- [ ] Interns: do intern terms differ (they often have separate agreements)?

**If any answer is unclear:** ask your manager or HR before verifying. A short note you can send:

> I've been asked to review student resumes on a platform called Vouch, paid per review (about 15 minutes each). Students apply to many companies, including ours. I would give general resume feedback only: nothing confidential, no interview content, no referrals, and I am not part of any hiring decision. The platform uses my work email once to confirm where I work and keeps only a one-way hash of it. Is this OK under our outside-activities and conflict-of-interest policies?

**What Vouch does:** stores a one-way hash of your work email and the domain; shows students an alias; turns spoken feedback into text in your browser without storing audio; never contacts your employer about complaints; never pays or asks for referrals.

**Founder's task (board condition):** for each company on the launch list, collect links to what the company publishes about outside activities or conflicts of interest (for public companies this is often a code of conduct on the investor-relations site). File the link and date, not a summary claiming what it permits. If a company's published policy plainly forbids paid outside work related to its hiring, take that company off the list.

## Step 5: tools (smallest stack)

| job | tool | published price | why |
| --- | --- | --- | --- |
| Payments and payouts | Stripe + Stripe Connect (Express) | 2.9% + $0.30; $2/active account; 0.25% + $0.25/payout | built in |
| Hosting | Vercel Pro | $20/month | commercial use requires a paid plan |
| Database, auth, storage | Supabase Pro | $25/month (free tier possible at first) | built in |
| Email | Resend Free | $0 | built in |
| Bookkeeping | Wave Starter or a spreadsheet | $0 | enough at about 50 orders a month |
| Claims, reviewer log, weekly numbers | Google Forms + Sheets | $0 | until in-app ratings and a claim button exist |
| Admin actions (reassign, remove company) | Supabase dashboard with saved SQL | included | until an admin page is built (board condition: admin override) |

## Step 6: licences, permits and insurance (checklist to confirm)

| item | what to check | official page |
| --- | --- | --- |
| Business form | sole proprietor (default) or LLC; state filing and fees differ | your state's Secretary of State business page; [SBA: register your business](https://www.sba.gov/business-guide/launch-your-business/register-your-business) |
| EIN | free from the IRS, needed for an LLC or to keep your SSN off forms | [IRS EIN page](https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number) |
| Income tax on platform income | how the founder reports Vouch's take; whether reviewer payouts need reporting by the platform | an accountant; [IRS small business](https://www.irs.gov/businesses/small-businesses-self-employed) |
| Sales tax | whether online resume review is taxable in your state or buyers' states | your state's revenue department; an accountant |
| Stripe Connect obligations | Stripe's Connected Account Agreement and platform requirements | [stripe.com/legal/connect-account](https://stripe.com/legal/connect-account) |
| Terms of Service and Privacy Policy | must match what the app really does (redaction, hash, retention, refund and guarantee rules); state a retention rule only once it exists (`offer.md` S8) | a lawyer or clinic (startup line $500, estimate) |
| Privacy laws | resumes contain personal data even when redacted; state privacy laws differ | [FTC privacy and security guidance](https://www.ftc.gov/business-guidance/privacy-security) |
| Advertising claims and endorsements | no fake reviews; disclose paid partnerships | [FTC Endorsement Guides](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking) |
| Campus rules | solicitation, posting flyers, using the school's name or logo | the pilot campus's student-life and brand policies |
| Insurance | general or professional liability is optional at this size; ask an agent | an insurance agent |

## Step 7: risk register

| # | risk | likely | how bad | the plan |
| --- | --- | --- | --- | --- |
| 1 | No free reviewer at a company someone wants | high | high (refund, lost buyer) | List only companies with an active reviewer (SOP 2); recruit from the waitlist's "company" field; show "no reviewer free right now" only when true |
| 2 | A reviewer's employer objects, or a reviewer quits over policy | medium | high (supply at that company disappears) | Employer checklist before verifying; public-policy links per company; more than one reviewer per launch company where possible; never argue with an employer |
| 3 | Quality claims above 15% | medium | high (margin goes negative: each claim is $15 to $19) | SOP 3 weekly check; read every review in the pilot; coach or remove weak reviewers |
| 4 | Founder unavailable (exams, illness, travel) | high | medium | Turn off new orders (Vacation Mode for all, or remove all companies) before any gap over 24 h; automatic refunds cover the rest |
| 5 | Demand below break-even (under 1 order a day) | high | medium (losses are small: fixed $45/month) | Stay on Supabase free tier until volume, keep fixed costs at $20 to $45; follow the change triggers in `marketing.md` |
| 6 | Speech capture fails on some browsers | medium | medium | Log failures by browser; typed fallback (up to 30%) exists; tell reviewers which browsers work |
| 7 | Redaction misses personal data | low | high (privacy) | Applicant confirms the black boxes before upload; SOP 4 privacy steps; fix the redaction rule and tell affected users |
| 8 | Name or trademark conflict (`brand.md`) | medium | medium (rename costs) | Run the USPTO check before printing anything; fallback name Insider Read |
| 9 | Applicant expects a referral and complains or disputes the charge | medium | low to medium ($15 dispute fee) | "Feedback, not a referral" on the page, checkout and email; respond to disputes with the delivered review |
| 10 | Pair moves off-platform after the connect unlock (board) | medium | low now, higher later | Keep the connect opt-in and rare; it is not sold; measure how many repeat orders come from the same pair |
| 11 | Stripe holds or reviews the platform account | low | high (no payments) | Complete Stripe's business profile honestly before the pilot; keep Terms, refund policy and support email visible on the site |

## Output

This file. `numbers.json` unchanged (the CFO already used published Stripe Connect fees). Next: `launch.md`.
