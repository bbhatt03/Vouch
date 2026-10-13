# Vouch: launch plan

Date: 2026-10-13. Owner of every task: the founder (solo), unless a line says otherwise. Public launch: **Tuesday, January 26, 2027** (`marketing.md`). Before that, a paid real-world test in November 2026, because the simulated panel is not proof and the plan's volume rests on an assumed 8.5% visitor-to-paid conversion (`cfo-sources.md`).

## Step 1: the real-world test (first)

**The test: a two-week paid pilot at one campus, with real Stripe checkout at the real price.** Vouch is a built service marketplace, so the cheapest honest test is real orders, not a waitlist: a waitlist would measure interest, and the panel already says interest exists.

- **Where:** one campus (the founder's), only companies with at least one verified reviewer with payouts on.
- **When:** Monday, November 9 to Sunday, November 22, 2026.
- **Offer:** The Insider Read at $19 (reviewer $14), redo-or-refund guarantee, Revision Check included (pilot orders count toward the 150-order cap; the printed end date is February 28, 2027, see `marketing.md`).
- **Traffic:** club posts and the founder's own channels only, each with a tracking link. No paid ads.
- **Spend:** the legal review (needed before taking money from the public, estimate $500) and about $50 of printing. Nothing else in the startup list is spent before the result.

**The success line (written before the test runs):**

> **By Sunday, November 22, 2026: at least 12 paid orders at $19 from at least 150 unique checkout-page visitors (8% or more paid conversion), with at least 10 reviewers verified with payouts enabled across at least 8 companies, every order delivered within 48 hours or refunded automatically, and fewer than 2 quality claims per 10 orders.**

How it compares with the panel: 34% of simulated buyers said they would buy at $15 (17 of 50); the plan already cuts that to 8.5% of visitors. The success line sits at the plan, not at the panel.

**What the result means:**

| result | decision |
| --- | --- |
| Meets the line | Keep the January 26 launch. Re-run `unit_economics.py` with the real conversion, reviews per reviewer and claim rate. |
| Conversion 4% to 8% | Launch, but re-run the CFO at the real rate; if year 1 gets worse, fix the offer first. |
| Conversion under 4%, or under 6 orders | Trust real buyers over the panel. Do not launch on January 26. Go back to `/founder-offer` (sample review, pool count) or `/founder-pricing` ($15 vs $19 split). |
| Fewer than 5 reviewers verified | Supply is the problem, as the board predicted. Before launch, test the alternative verification path from `offer.md` (offer letter or intern badge checked by hand), labelled as a product change. |
| Claims of 2 or more per 10 orders | Fix reviewer guidance (SOP 1 and 3 in `ops.md`) before launch. |

If traffic reaches 200+ visitors, also run `pricing.md`'s $15 vs $19 split. With fewer, note the direction only.

## Step 2: the countdown (today to January 26, 2027)

**Critical path** (any slip moves the test or the launch): ★

| week of | task | deadline | done when |
| --- | --- | --- | --- |
| Oct 13 | ★ Message 30 students back from internships at the pilot campus about reviewing (SOP 1) | Sun Oct 18 | 30 messages sent, replies logged |
| Oct 13 | Run the USPTO check for "Vouch" (`brand.md`) | Sun Oct 18 | result filed; rename decision made |
| Oct 13 | Write the one-page employer-policy checklist and HR note (`ops.md`) | Sun Oct 18 | document linked from the reviewer sign-up |
| Oct 19 | ★ Draft Terms of Service and Privacy Policy from what the app really does; ask two lawyers or a clinic for quotes | Fri Oct 23 | drafts done, quotes in |
| Oct 19 | ★ Change pricing in `src/lib/pricing.ts` to $19 / $14 (standard), Express $9 to the reviewer; update the pitch on the site | Sun Oct 25 | tests pass; checkout shows $19 |
| Oct 19 | Collect public outside-activity policy links for each pilot company (`ops.md`) | Sun Oct 25 | links and dates in the sheet |
| Oct 26 | ★ Build the claim path: claim form, saved and tested reassign SQL, refund steps (SOP 3) | Fri Oct 30 | one test order claimed, reassigned and refunded in test mode |
| Oct 26 | ★ 10 reviewers verified with payouts enabled; at least 8 companies live | Fri Nov 6 | count in the reviewer sheet |
| Oct 26 | Stripe live mode: business profile complete, refund policy and support email visible | Fri Oct 30 | live mode active |
| Nov 2 | ★ Legal review of Terms and Privacy done and published | Fri Nov 6 | pages live |
| Nov 2 | Ask club officers for posts during Nov 9 to 22; tracking links made | Fri Nov 6 | at least 4 clubs agreed |
| Nov 2 | Upgrade Vercel to Pro (commercial use) | Sun Nov 8 | plan active |
| **Nov 9** | **Test runs** (Step 1) | **Sun Nov 22** | result against the success line |
| Nov 23 | Decide: launch on Jan 26 or go back to offer or pricing (table above); re-run the CFO with real numbers | Sun Nov 29 | decision written in this file |
| Nov 30 | Fix what the test showed (e.g. sample review with consent, company pool count, browser note for dictation) | Sun Dec 13 | shipped |
| Dec 14 | Exams and break: keep only companies with reviewers who are available; turn off the rest | Sun Jan 3 | live list matches availability |
| Jan 4 | ★ Recruit reviewers for spring: returning interns, plus every company asked for on the waitlist | Fri Jan 15 | at least 15 reviewers active (estimate target) |
| Jan 4 | Brand: final wordmark and profiles (`brand.md`); handles claimed | Fri Jan 8 | profiles live |
| Jan 4 | Consent from one pilot applicant and reviewer for the sample review (written) | Fri Jan 8 | sample on the site |
| Jan 11 | Marketing calendar starts (`marketing.md`, from Jan 12) | Tue Jan 12 | first posts out |
| Jan 18 | Soft open: 5 friends at full price, real orders, watched end to end | Fri Jan 22 | all delivered on time |
| Jan 25 | Final checks (run sheet below) | Mon Jan 25 | checklist done |
| **Jan 26** | **Public launch at the pilot campus** | | |

Second campus: fall of year 1 (month 8 in `numbers.json`), only after the first campus holds at least 0.99 orders a day (break-even) for a month.

## Step 3: launch day run sheet (Tuesday, January 26, 2027)

| time | what | where |
| --- | --- | --- |
| 7:30 | Check every listed company has a free reviewer; remove any that does not | Supabase dashboard |
| 7:45 | Place a test order with a real card, then refund it | site, Stripe |
| 8:00 | Waitlist email: price, what you get, guarantee, "feedback, not a referral", the Feb 28 date | Resend |
| 8:15 | Club channel posts with tracking links; LinkedIn post | clubs, LinkedIn |
| 9:00 | Launch video (hook 1) | TikTok, Instagram |
| 10:00 to 16:00 | Classes. Check orders between classes (5 minutes each) | phone |
| 12:00 | Reply to every message and comment | all |
| 16:00 | Message reviewers with new orders; confirm they have seen them | app |
| 18:00 | Club meeting slot if one is booked (5 minutes, hook 2 slide) | in person |
| 21:00 | Order check: none under 36 hours left without a start; numbers in the sheet (visitors, orders, conversion) | dashboard, sheet |

**If something breaks** (from the risk register in `ops.md`):
- Checkout fails: pull the posts (edit to "back in an hour"), test in Stripe test mode, check the status pages of Stripe and Vercel.
- A company gets orders but no reviewer is free: remove the company from the list immediately; the automatic reassignment and refund cover existing orders.
- Resend 100 emails a day limit approached: upgrade to Pro ($20/month) for the week.
- A privacy problem (a name not redacted): SOP 4 in `ops.md`, same day.

## Step 4: the first 30 days (January 26 to February 25, 2027)

**Weekly numbers** (Sunday, with SOP 5 in `ops.md`):

| number | source | target | change something if |
| --- | --- | --- | --- |
| Orders a day, 7-day average | CFO | 0.99 = break-even; month 1 plan 0.47 | under 0.47 after week 2 |
| Visitor-to-paid conversion | marketing | 8.5% | under 4% for two weeks |
| Orders lost to "no reviewer free" | ops | under 10% | over 20% |
| Quality-claim rate | offer, ops | under 10% (reserve) | over 15% |
| Reviews per active reviewer per month | CFO (Connect fee estimate assumes 2.5) | 2.5 | under 1.5 (the per-order Connect fee rises above $1.33) |
| Paid-social cost per paid order (Feb 8 to 12 test only) | marketing | under $1.67 | over $1.67: stop paid |

**Reviews:**
- **Day 7 (Tuesday, Feb 2):** Is every order on time? Which companies did buyers ask for that we lack? Which channel brought the orders (tracking links)?
- **Day 14 (Tuesday, Feb 9):** Is conversion near 8.5%? What do claims say about review quality? Which hook worked? Is any reviewer doing most of the work (a supply risk)?
- **Day 30 (Thursday, Feb 25):** Re-run `unit_economics.py` with real conversion, orders a day, claim rate and reviews per reviewer. Re-run `compile.py`. Decide: keep going at one campus, fix the offer, test $12 reviewer pay (`pricing.md` rule), or stop. The launch bonus ends February 28 or at 150 orders; do not extend it.

## Output

This file. Next: `/founder-plan` compiles everything.
