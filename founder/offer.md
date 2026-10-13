# Vouch: the offer

Date: 2026-10-13. Method: the Offers lens in `.claude/skills/founder-board/lenses.md` (our summary of a published framework, not anyone's words). Inputs: both panels (`applicants/panel/results.md`, `reviewers/panel/results.md`), `competitors.md`, `board.md`, `pricing.md`, and the product as built (`docs/DESIGN.md`). No `numbers.json` yet: costs below use only Stripe 2.9% + $0.30, the reviewer splits, and Vercel Pro about $20 a month. Anything else is marked as an estimate.

**What the offer must fix, from the panels:**
- Applicants (34% buy at $15): trust in the reviewer (13 of 33 passes), "a review is not a referral" (19 of 50 mention referrals), free alternatives and ChatGPT (20 mention ChatGPT or AI), "show me a sample or a free first one" (20 of 33 passes), 48h too slow (7).
- Reviewers (24% sign-up): employer permission and work-email exposure (33 of 38 passes), "what if a student complains" (about 6), empty queue (2), pay (2).

**What is off the table:** anything that promises a referral, an interview, a reply to a cold message, or a "warm intro". Many applicants asked for exactly that (P001, P008, P011, P030, P038 and others). Vouch never sells referrals and cannot guarantee one, so the offer sells the review, says so plainly, and keeps the opt-in connect as a possibility, never a promise. Also off the table: a free first review (cost: a $14 payout per free order with no revenue, before any abuse) and any legal assurance to reviewers about their employer.

---

## Step 2: the problem list (28, both sides)

Applicants, before buying:
1. "I can't tell if they're any good or if they'll give me something useful." (P010)
2. "A stranger who may not even be at the company I want." (P002)
3. Is there anyone at my target company on Vouch at all? (board risk 1: an empty company means a wait and a refund)
4. "ChatGPT already checks my resume for free." (P009; 20 of 50 mention ChatGPT or AI)
5. Career center and Reddit are free. (price passes, 6)
6. "$15 is a real chunk of what I make in a month." (P038)
7. "A free sample review from an alum at the company I'm targeting" before paying. (20 of 33 passes asked for free or a sample)
8. "A review isn't a referral, and the referral is what I actually need." (P007; 19 of 50)
9. "I don't want to upload my resume to a random site." (P009)
10. "Who can see my resume and is it deleted after?" (would-flip answer)
11. Billing and refund fights at other services. (competitor complaint 1: TopResume, Simplify, Jobscan)

During:
12. "48 hours is too slow, my deadline is tomorrow." (P023)
13. Reviewer no-show. (competitor complaint 3: Prepfully)
14. One review, one checkout, no clear package. (board: "a named, complete package rather than a single review")

After:
15. Generic or thin feedback with no recourse. (competitor complaint 2; board risk 4: "the guarantee covers speed, not quality")
16. I fix my resume and still do not know if the fixes are right.
17. "The 'connect' part is just another cold DM with extra steps." (P008)

Reviewers:
18. "Is this allowed by my employer?" (33 of 38 passes)
19. "I don't want my work email tied to a side gig, even if it's only hashed." (P043)
20. "Whether a one-way hash really means nobody can tie my account back to me." (P006)
21. "What if someone I review complains about me" and it follows me to work? (P004, P020, P032, P034, P044)
22. Conflict of interest reviewing candidates for my own employer. (P028, P033)
23. "Feeling pressured to refer strangers into my firm." (P040)
24. "Will there actually be enough resumes for me to review?" (P025, P047)
25. "$12 for 15 minutes is less than I'd earn for my own time." (P046)
26. "I'd feel weird talking to a recording." (P046)
27. "The payout setup and the hassle of being paid per review." (P014)
28. "A Stripe payout I cannot explain to HR." (P039)

---

## Step 3: solutions, scored

Value to the buyer 1 to 5 (5 = kills a top objection). Cost to deliver 1 to 5 (1 = near zero per order and little build). "Exists" means true in the product today; "build" means a recommendation that needs building before it can be promised.

| # | solves | solution | status | value | cost | keep? |
| --- | --- | --- | --- | ---: | ---: | --- |
| S1 | 15, 1, 13 | **Useful-or-redone guarantee**: if the review misses the standard, a different verified reviewer redoes it free, or a full refund if none is free within 48h | build (run by hand at first: the founder reassigns from the admin side) | 5 | 3 ($1.50 per order at 10% claims, see below) | keep: guarantee |
| S2 | 16, 1, 14 | **Revision Check** (the V2 add-on): same reviewer checks the revised resume | exists (+$5, reviewer $4 paid only if used) | 4 | 2 ($4 when used) | keep: bonus 1 |
| S3 | 7, 1 | **One real sample review** on the page: a redacted resume with the pins and spoken-feedback text, used with that applicant's and reviewer's written consent | build (no sample reviews exist) | 4 | 1 | keep: bonus 2 |
| S4 | 3, 2, 1 | **See the pool before you pay**: for the chosen company, the number of active verified reviewers and their typical turnaround; only companies with an active reviewer can be selected | build (reviewer cards exist for direct pick; the count and the filter do not) | 4 | 1 | keep: bonus 3 |
| S5 | 12 | 24h Express | exists (+$10) | 3 | 1 | keep, as add-on |
| S6 | 11, 13 | Automatic refund if 48h is missed (one reassignment first) | exists | 3 | 1 (Stripe fee on a refund, about $0.85) | keep, in core |
| S7 | 9, 10 | Redaction in the browser, applicant confirms the black boxes, only the redacted copy (no text layer, no metadata) is uploaded; "Download Redacted Preview" | exists | 3 | 1 | keep, in core |
| S8 | 10 | Written retention rule (who can see the file, when it is deleted) | build (no deletion rule is stated today; do not claim one until it exists) | 2 | 1 | later |
| S9 | 4, 5 | Position against free: "run it through ChatGPT first, then pay for the part it can't give you: someone at that company" | copy only | 3 | 1 | keep, in pitch |
| S10 | 8, 17 | Say plainly: feedback, not a referral; connect is opt-in and may not happen | copy only | 3 | 1 | keep, in pitch |
| S11 | 8 | Guarantee a referral, reply or interview | not possible | (5) | n/a | **no: never** |
| S12 | 7, 6 | Free first review | not built | 4 | 5 ($14 payout, $0 revenue) | no |
| S13 | 14 | Named ladder: Insider Read / + Revision Check / Pick Your Insider | checkout change | 3 | 1 | keep (see `pricing.md`) |
| S14 | 18, 22 | **Before-you-sign-up checklist**: what to look for in an outside-work or conflict-of-interest policy, and a short note a reviewer can send their manager or HR | build (a one-page doc) | 5 | 1 | keep: reviewer offer |
| S15 | 18 | Founder's public-policy read for the first target companies (links to what each publishes, not a legal opinion) | build (board condition) | 4 | 2 (founder time) | keep, pilot companies only |
| S16 | 19, 20 | State exactly what is kept: a peppered one-way hash of the work email and the domain; the raw address is discarded after verification; the only message sent to it is the one-time code | exists | 4 | 1 | keep: reviewer offer |
| S17 | 21 | **Reviewer pay protection**: a reviewer keeps the pay for every submitted review even if the applicant uses the redo guarantee; complaints come to Vouch, which never contacts the reviewer's employer | build (policy; payout already happens on submission) | 4 | 1 (already counted in S1) | keep: reviewer offer |
| S18 | 23, 22 | Say plainly: you are not hiring, scoring or referring for your company; referrals are never paid or required | exists | 3 | 1 | keep |
| S19 | 24 | Show open orders at your company before you verify | build | 3 | 1 | keep: reviewer offer |
| S20 | 25 | Pay $14 per standard review (from $12) | config change | 2 | 3 ($2 per order) | keep (see `pricing.md`) |
| S21 | 26 | Typed feedback instead of spoken | build; conflicts with the spoken-feedback quality rule | 2 | 3 | no, at launch |
| S22 | 27, 28 | Payouts through Stripe Express with earnings on one page; reviewer handles their own tax and HR questions | exists | 2 | 1 | keep, no new claim |
| S23 | 12 | Same-day standard turnaround at $19 | not deliverable with current supply | 3 | 4 | no |

---

## The applicant offer: "The Insider Read"

**The core:** a resume read by someone verified at the company you are applying to, in 48 hours: at least 3 pinned comments on your resume and spoken feedback written out as text, telling you what they would change for that company and role. Your name, email, phone and links are blacked out in your browser before anything is uploaded. **$19.**

**Bonus 1, Revision Check (kills "I'll fix it and still not know"):** send your revised resume and the same reviewer looks again. Included free through November 30, 2026, or the first 150 orders, whichever comes first; after that it is the existing +$5 add-on, or the $24 Better rung.

**Bonus 2, a real sample review (kills "show me before I pay"):** one complete, redacted example on the page, with consent. *Recommendation, needs building before it is promised.*

**Bonus 3, see the pool before you pay (kills "is anyone real at my company"):** for the company you pick, how many verified reviewers are active and their typical turnaround; companies with none are not sold. *Recommendation, needs building. Until it is built, keep the launch company list to companies with at least one active reviewer, by hand.*

**The guarantee, "Useful or redone":** two parts.
- Speed (exists today): if the review is not delivered in 48 hours (24 for Express), you are refunded automatically; the reviewer gets one reassignment first.
- Quality (new): within 3 days of delivery, if the review has fewer than 3 comments specific to your resume, or nothing tied to your target company or role, or you tell us in one line what was missing, a different verified reviewer redoes it free within 48 hours (same company when one is available). If no other reviewer can take it, you get a full refund. One claim per order. The original reviewer is still paid.

**Urgency (real only):** the launch bonus has a printed end date (November 30, 2026, or 150 orders) that is never extended. The other real clock is the buyer's own application deadline; Express exists for it. No countdown timers, no "only N spots left" unless a company's reviewer slots are actually full (the product caps each reviewer at 3 open orders, so "no reviewer free at this company right now" can be true and should be shown only when it is).

**The name:** **The Insider Read** (ladder: Insider Read $19, Insider Read + Revision Check $24, Pick Your Insider $40; see `pricing.md`).

### What the guarantee costs (modelled before promising it)

Per claim: if another reviewer redoes it, Vouch pays that reviewer $14 with no new charge. If no reviewer is free, Vouch refunds $19 after the first reviewer was already paid $14 on submission, and Stripe keeps its fee (assumption to confirm), so the order goes from +$4.15 to about -$14.85, a $19 swing. Assumed mix: 80% redo, 20% refund (estimate).

| claim rate (estimate) | cost per claim | cost per order | Vouch net per $19 order after guarantee |
| ---: | ---: | ---: | ---: |
| 5% | $15.00 | $0.75 | $3.40 |
| **10% (planning rate)** | $15.00 | **$1.50** | **$2.65** |
| 15% | $15.00 | $2.25 | $1.90 |

Speed refunds: refunded before payout, so the cost is the Stripe fee, about $0.85 per miss; at an estimated 5% miss rate that is about $0.04 per order.

**Net per order, all in (estimates marked):**

| | after launch | during launch bonus |
| --- | ---: | ---: |
| Vouch net at $19 / $14 | $4.15 | $4.15 |
| Revision Check bonus (50% use, estimate) | n/a | -$2.00 |
| Quality guarantee (10% claims, estimate) | -$1.50 | -$1.50 |
| Speed refunds (5% misses, estimate) | -$0.04 | -$0.04 |
| **Net per order** | **about $2.61** | **about $0.61** |

The guarantee is affordable at $19 and barely so at $15: at $15 the same 10% claim rate (claims cost about $12.60 each there) takes about $1.26 of a $2.27 net. The launch period is thin by design and capped at 150 orders (at most about $300 of margin given up versus no bonus: 150 orders at about $2, estimate). If claims run above 15% in the pilot, the problem is reviewer quality, not the guarantee: fix onboarding before widening launch. Acquisition cost is not in these numbers; the CFO must add it.

What has to be built for the guarantee to be honest: a "this review missed" button or form (an email to the founder is enough for the pilot), an admin action to reassign a completed order to a new reviewer, and the claim rule written on the checkout page. Ratings (board condition) can come after.

### Value equation, applicants (1 to 10)

| element | before ($15 pitch) | after | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome | 5 | 6 | Revision Check: the outcome becomes "a resume someone at the company has checked twice", stated honestly as feedback, not a referral |
| Perceived likelihood | 3 | 6 | Useful-or-redone guarantee; sample review; pool count per company; verified work email (already there) |
| Time to result | 6 | 7 | 48h with automatic refund; Express named for deadline buyers; revision turnaround with the same reviewer |
| Effort and sacrifice (higher = less) | 7 | 8 | One checkout for review plus revision; the money is no longer at risk if the review is thin |

Likelihood is the biggest gap and the biggest move, as the board predicted. Dream outcome stays modest on purpose: the honest outcome is better feedback, not a referral.

---

## The reviewer offer: "Review on your terms"

The #1 reviewer objection is employer permission and work-email exposure (33 of 38 passes). Vouch cannot answer "does my employer allow this", and must not try. What it can do is be exact about what it keeps, make the check easy, and remove the reasons a complaint could reach work.

**What is true today (state it exactly):**
- Your work email is used once, to confirm where you work. Vouch stores a one-way hash of it and the domain, and discards the address. The only thing ever sent to it is the one-time verification code.
- Students see an alias, not your name. Your name is shared only if a student you asked to connect with accepts.
- Spoken feedback is turned into text in your browser; no audio is stored.
- You are not hiring, scoring or referring anyone for your company. Referrals are never paid and never required.
- Pay arrives through Stripe; Vacation Mode pauses new orders anytime.

**What Vouch adds (recommendations, need building):**
1. **A before-you-sign-up checklist** (one page): the policy words to look for (outside employment, conflicts of interest, use of company email, candidate contact), and a two-paragraph note a reviewer can send to their manager or HR describing exactly what Vouch is. It says in plain words: this is not legal advice and Vouch cannot tell you your employer's answer.
2. **Public-policy notes for the pilot companies**: links to what each first target company publishes about outside work, gathered by the founder (board condition). Not a legal opinion, and not a statement that any employer approves.
3. **Pay protection**: you keep the pay for every review you submit, even if the student uses the redo guarantee. Complaints come to Vouch, and Vouch does not contact your employer about them.
4. **See the queue before you verify**: the number of open orders at your company, shown before you enter a work email, so you decide whether it is worth it first.

**Pay:** $14 per standard review (from $12), $20 when a student picks you, +$9 for Express (recommended; $10 today), $4 for a revision check, $8 for a cover letter or cold DM audit.

**No legal claims, ever:** do not say "your employer is never notified" as a guarantee of anything outside Vouch's control, do not say "this is allowed", and do not say "anonymous". Say what Vouch stores and does.

### Value equation, reviewers (1 to 10)

| element | before | after | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome (useful side income, helping students) | 5 | 5 | unchanged; $14 is a small step, not a new outcome |
| Perceived likelihood (it works and does not cause trouble at work) | 2 | 5 | exact data statement; checklist and HR note; pay protection; queue shown before verifying |
| Time to result (first paid review) | 7 | 7 | unchanged |
| Effort and sacrifice (higher = less) | 6 | 7 | the employer check becomes a 10-minute task with a ready note instead of an open worry |

The reviewer offer can lower the fear but cannot remove it: some reviewers will check, and some employers will say no. That is a real supply limit the pilot must measure (board condition: "a written read on employer policies").

---

## Step 5: re-test

Not run here. Before either pitch goes live, three things it promises must exist: the one-page employer checklist and HR note (a document), the redo-or-refund claim path (by hand is fine for the pilot), and the price and pay changes in `pricing.ts`. The pitches leave out the sample review and the pool count because they are not built yet. The new pitches are in `applicants/pitch.md` and `reviewers/pitch.md` (old ones kept as `pitch-v1.md`). The controller runs the quick panel with the same seeds (11 applicants, 22 reviewers) and records the buy rate before (34% and 24%) and after, and which objections dropped. Note for that reading: the new applicant pitch says $19, so a flat buy rate at a 27% higher price is itself a gain in net per visitor. If nothing moves on the reviewer side, the problem is the market (employer risk), not the offer.

## Step 5: re-test result (same 20 personas per side, same seed, old pitch vs new)

| side | v1 pitch | v2 pitch (The Insider Read) | flips |
| --- | --- | --- | --- |
| Applicants | 3 / 20 buy at $15 | 3 / 20 buy at $19 | 2 no to yes (P010, P013), 2 yes to no (P011, P015) |
| Reviewers | 3 / 20 sign up at $12 | 2 / 20 sign up at $14 | 1 no to yes (P016), 2 yes to no (P017, P019) |

**Nothing moved.** On the applicant side the offer held the buy rate while the price rose 27% ($15 to $19), so revenue per 20 buyers rose from $45 to $57, but it did not convert a single extra buyer. The blockers are unchanged: "a review is not a referral" (need, 6), "ChatGPT and the career center are free" (price/trust/habit), and 48 hours being too slow. On the reviewer side, stating what is stored and offering an HR checklist did not reassure anyone: employer-permission worry rose from 11 to 15 of 18 passes. Per the skill: the problem is the market fit of each side, not the offer.

What this points to (for the CFO, marketing and launch to test with real people):
- Applicants: sell to the segments that buy (upperclassmen and recent grads, "pays for an edge", "deadline-driven"); stop marketing to free-only and AI-first students. Make speed the hook (Express) for deadline-driven buyers.
- Reviewers: the work-email requirement is the single biggest supply blocker. Recruit students just back from internships first (39% in the main panel vs 0 to 15% for alumni), and test a verification path that does not require a current work email (for example an offer letter or an intern badge checked by hand), clearly labelled as a product change to build and validate.
