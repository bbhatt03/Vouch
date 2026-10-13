# Vouch: where every number in numbers.json comes from

Date: 2026-10-13. Three kinds of source, in this order: the founder's own facts (the brief and the codebase), public prices checked today (linked), and estimates (labelled **estimate**, with the reasoning). Nothing here is a quote from a supplier.

## Unit and price

| input | value | source |
| --- | ---: | --- |
| unit | one paid review order | brief |
| price | $19.00 | `pricing.md`, recommended standard price (The Insider Read) |

All orders are modelled at the $19 base. The $24 and $40 rungs and Express are left out on purpose: their take-up is unknown, and leaving them out understates revenue rather than overstating it.

## Variable cost per order

| line | value | source and arithmetic |
| --- | ---: | --- |
| Reviewer payout | $14.00 | `pricing.md` (recommended pay) |
| Stripe card fee | $0.85 | Published: 2.9% + $0.30 per successful US card charge ([stripe.com/pricing](https://stripe.com/pricing)). 0.029 x 19 + 0.30 = $0.851. Stripe states fees are not returned on refunds. |
| Stripe Connect payout fee | $0.29 | Published: 0.25% + $0.25 per payout sent, under "You handle pricing for your users" ([stripe.com/connect/pricing](https://stripe.com/connect/pricing)). The app creates Stripe Express accounts and sends transfers (`src/server/payments/stripe.ts`), so the platform pays this. 0.0025 x 14 + 0.25 = $0.285. **Estimate:** one payout per review (true if each reviewer's balance pays out daily and they rarely do two reviews in a day). |
| Stripe Connect active-account fee | $0.80 | Published: $2 per monthly active account; "an account is active in any month payouts are sent to its bank account or debit card" ([stripe.com/connect/pricing](https://stripe.com/connect/pricing)). **Estimate:** $2 / 2.5 reviews per active reviewer per month (reviewer panel: 2.5 first-month reviews per sign-up, `reviewers/panel/results.md`) = $0.80. If reviewers do fewer reviews each, this rises (1 review a month = $2.00). |
| Quality guarantee reserve | $1.50 | **Estimate** from `offer.md`: 10% claim rate x $15 per claim (80% redo at $14 paid to a second reviewer, 20% refund of $19 after the first reviewer was already paid) |
| Speed refunds | $0.04 | **Estimate** from `offer.md`: 5% of orders miss 48h x $0.85 Stripe fee kept on the refund |
| **Total** | **$17.48** | contribution $1.52 |

Not included: Stripe dispute fees ($15 per dispute received, [stripe.com/pricing](https://stripe.com/pricing)); assumed rare at this price, watch it. Express add-on economics (excluded). Sales tax (ask an accountant).

## Fixed costs per month

| line | value | source |
| --- | ---: | --- |
| Vercel Pro | $20 | Published: Pro $20/month; Hobby is "for personal, non-commercial use" ([vercel.com/pricing](https://vercel.com/pricing)). The page also lists a $20/month developer seat; confirm whether the base price covers one seat. |
| Supabase Pro | $25 | Published: Pro from $25/month; free plan pauses projects after 1 week of inactivity, 500 MB database ([supabase.com/pricing](https://supabase.com/pricing)). Modelled at $25 from month 1 to be conservative; the brief says free tier first. What-if with $0: year 1 operating +$230 (see `cfo.md`). |
| Resend | $0 | Published: free plan 3,000 emails/month, 100/day; Pro $20/month ([resend.com/pricing](https://resend.com/pricing)). At about 47 orders a month (plan) with a handful of emails each, the free tier fits. |
| Founder's time | $0 | Solo student, unpaid (brief). This understates the true cost. |

## One-off startup

| line | value | source |
| --- | ---: | --- |
| Domain, 1 year | $12 | Brief ("about $12/year"); **estimate**, price depends on registrar and name |
| Terms of Service + Privacy Policy | $500 | **Estimate, no quote.** Founder drafts from the product's actual data handling, then pays for a limited review. Range used to pick it: $0 if a free university law clinic takes it, up to about $1,000 for a private lawyer (judgment, not a quote). Get two quotes. |
| Launch marketing | $250 | **Estimate.** About $50 printing (flyers, table tent cards), $150 for one small paid-social test, $50 for reviewer recruiting (coffee, snacks at info sessions). Kept small because the launch budget is not stated and max CAC is about $1.67 (see `marketing.md`). |
| Launch bonus (Revision Check included) | $300 | `pricing.md` **estimate**: about $2 per order at 50% use, capped at 150 orders = $300. Not a pre-opening cash cost, but a one-off promotion, so it sits here rather than in every order. |
| **Total** | **$1,062** | |

Not included (open questions): business registration (state fees vary; the founder may start as a sole proprietor, ask an accountant), a business bank account, insurance.

## Volume: plan_per_day and ramp_per_day (all estimates)

**Panel facts** (`panel/results.md`, copied from `applicants/panel/results.md`): 17 of 50 simulated buyers buy at $15 (34%); buyers say they would buy 1.1 times in the first month. The re-test at $19 (`offer.md`, Step 5) held 3 of 20 on the same personas who bought 3 of 20 at $15, so no change from the price rise; it does not raise the 34%.

**Why 34% is an upper bound:** it is stated intent from simulated buyers who were all shown the full pitch. Real visitors include free-only and AI-first students (0% in the panel), people who never read past the headline, and people whose target company has no reviewer.

**Assumptions:**
1. Real paid conversion of page visitors = 34% x 0.25 haircut = **8.5%** (estimate; the 0.25 is a judgment, chosen to be conservative; the launch test measures the real number).
2. Orders per buyer in their first month = **1.1** (panel).
3. Visitors per month to the checkout page from the target segments (upperclassmen and recent grads in tech, finance, consulting), reached through clubs, class chats and the career-fair calendar at one campus, then two (estimate, not based on enrollment data):

| month (month 1 starts at launch, 2027-01-26) | campuses | visitors (estimate) | orders = visitors x 0.085 x 1.1 | orders a day (/30) |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1 | 150 | 14.0 | 0.47 |
| 2 | 1 | 250 | 23.4 | 0.78 |
| 3 | 1 | 300 | 28.1 | 0.94 |
| 4 (end of spring term, estimate) | 1 | 250 | 23.4 | 0.78 |
| 5 (summer, estimate) | 1 | 100 | 9.4 | 0.31 |
| 6 (summer) | 1 | 100 | 9.4 | 0.31 |
| 7 | 1 | 150 | 14.0 | 0.47 |
| 8 (fall recruiting, second campus added) | 2 | 400 | 37.4 | 1.25 |
| 9 | 2 | 500 | 46.8 | 1.56 |
| 10 | 2 | 500 | 46.8 | 1.56 |
| 11 | 2 | 300 | 28.1 | 0.94 |
| 12 | 2 | 300 | 28.1 | 0.94 |
| **Year 1** | | 3,300 | **about 309 orders** | |

**plan_per_day = 1.56**: two campuses with 500 visitors a month between them, at the fall peak (500 x 0.085 x 1.1 / 30). The seasonal dip is an estimate that recruiting slows over the summer; adjust it to the real campus calendar.

## Capacity: capacity_per_day (estimate)

Bounded by reviewer supply, not by software.

- Reviewer panel (`reviewers/panel/results.md`): 24% of simulated reviewers sign up; each does 2.5 reviews in the first month. The re-test was 2 of 20 (10%).
- **Assumption:** the founder personally contacts **150** eligible reviewers across the two campuses by fall of year 1 (students back from internships first, the panel's best segment at 39%) (estimate).
- Reviewers = 150 x 24% = **36**. Reviews a month = 36 x 2.5 = 90. **capacity_per_day = 90 / 30 = 3.0.**
- At the re-test's 10%: 15 reviewers, 37.5 reviews a month, **1.25 a day**, which is below the plan (1.56) and barely above break-even (0.99).
- Capacity is really per company: a reviewer can only take orders for their own employer. Total capacity of 3.0 a day does not mean any given company has a reviewer free. Launch only companies with an active reviewer (`offer.md`).

## What replaces these estimates

The launch test (`launch.md`) measures real visitor-to-paid conversion, reviews per reviewer, and claim rate. Re-run `unit_economics.py` with those three numbers as soon as the test ends.
