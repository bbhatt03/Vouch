# Vouch: the CFO's note

Date: 2026-10-13. Inputs: `numbers.json`; every source and every estimate is in `cfo-sources.md`. The tool's full report follows this note. Volumes are estimates built on a simulated panel and a stated reach assumption, not on sales.

**The margin.** Each $19 order leaves **$1.52** after the reviewer's $14, Stripe's card fee ($0.85), Stripe Connect's payout and active-account fees ($0.29 + $0.80, from Stripe's published Connect pricing) and the guarantee reserve ($1.54, offer.md's estimate). That is an 8% contribution. At the plan volume (1.56 orders a day, estimate) the profit margin after the $45 a month of software is **3%**. Break-even is **0.99 orders a day** (the tool rounds it up to 1), about 30 orders a month. Year 1 operating result: **-$70** on $5,877 of revenue; after the $1,062 startup spend, **-$1,132**. The startup money is not earned back in year 1.

Note versus `pricing.md` and `offer.md`: they put Vouch's net at $4.15 before the guarantee and $2.61 after it. Both left out Stripe Connect's own fees, because the app pays reviewers through Stripe Express accounts (`src/server/payments/stripe.ts`), and Stripe charges the platform $2 for every account that receives a payout in a month plus 0.25% + $0.25 per payout ([stripe.com/connect/pricing](https://stripe.com/connect/pricing)). That is about $1.09 per order and is the main reason the margin is thinner than earlier files said.

**The line to watch: reviewer pay and the guarantee claim rate, then volume.** Contribution is $1.52 on a $19 price, so small changes swing the result:
- Price -10% ($17.10, same costs): break-even is never reached; year 1 -$658.
- Unit costs +15%: break-even never; year 1 -$881.
- Volume -20%: year 1 -$164. Volume x2 (ramp doubled): year 1 +$400, still -$662 after startup.
The ramp is the softest input (a 25% haircut on a simulated 34% buy rate and an assumed 500 visitors a month at two campuses), but per-order cost is what decides whether more volume helps at all.

**Cash.** The founder needs about **$1,192** before it pays for itself: $1,062 of one-off spend (of which $500 for legal review and $250 for launch marketing are estimates with no quote) plus about $130 of monthly losses. The launch budget was not stated; this is an open question for the founder.

**Three ways to improve the margin (each run through the tool, one change at a time):**

| change | what it moves | contribution | margin at plan | year 1 operating |
| --- | --- | ---: | ---: | ---: |
| Base | | $1.52 | 3% | -$70 |
| 1. Keep reviewer pay at $12 if the pay test shows $14 does not lift reviewer completion (`pricing.md` already sets this rule) | reviewer payout $14 to $12 | $3.53 | 14% | +$552 |
| 2. Get quality-claim rate to 5% through reviewer onboarding (the planning rate is 10%) | guarantee reserve $1.50 to $0.75 | $2.27 | 7% | +$162 |
| 3. Pay reviewers once a month instead of per review (changes the "paid on submission" promise in the reviewer pitch; earnings still show right away) | payout fee $0.29 to $0.11 per order | $1.70 | 4% | -$14 |
| All three together | | $4.45 | 18% | +$836 |

Two other levers, also run: staying on Supabase's free tier until volume justifies Pro (fixed $45 to $20) gives year 1 +$230; moving to $22 with reviewer pay $16 (a `pricing.md` candidate, on the "too expensive" cliff) gives $2.43 contribution and +$212. Option 1 is the biggest single lever, but it cuts against the reviewer side, which is the scarce side; test it, do not assume it.

**The board's money conditions** (`board.md`):
- "Measure acquisition cost per paying applicant and show positive margin per order": **half met.** Margin per order is positive ($1.52) on paper. Acquisition cost is not measured; at $1.52 per order and 1.1 orders per buyer in month one, the most Vouch can pay to win a buyer and break even in month one is about **$1.67**. Paid acquisition is effectively off the table until margin rises.
- "Test a higher-priced bundle": not yet tested with real buyers (the launch test does this).

Revenue is before tax; whether US states charge sales tax on this service is a question for an accountant. Not financial, tax or legal advice: an accountant should check the structure, how reviewer payouts are reported for tax, and sales tax before money moves.

---

# Unit economics: Vouch (The Insider Read: $19 resume review by a verified insider; sources in cfo-sources.md)

Every number below comes from the input file. Nothing is looked up or guessed.

## One order

| line | per order |
| --- | ---: |
| Price | $19.00 |
| Reviewer payout (pricing.md) | -$14.00 |
| Stripe card fee, 2.9% + $0.30 (published) | -$0.85 |
| Stripe Connect payout fee, 0.25% + $0.25 on $14, one payout per review (published; estimate of payout count) | -$0.29 |
| Stripe Connect $2 per active reviewer per month / 2.5 reviews each (estimate) | -$0.80 |
| Quality guarantee reserve, 10% claims (offer.md estimate) | -$1.50 |
| Speed refunds, 5% misses x $0.85 (offer.md estimate) | -$0.04 |
| **Contribution** (what each order leaves to pay the fixed costs) | **$1.52** (8%) |

## The margin that matters

Fixed costs: $45 a month (Vercel Pro (published) $20, Supabase Pro (published; free tier possible at first) $25, Resend free tier (published) $0).

- **Break-even: 1 orders a day.** Below that you lose money every month.
- **Profit margin at your plan** (2 a day): **3%** of every sale, after every cost.
- Capacity: 3.0 a day.

## Year 1, month by month

| month | orders a day | revenue | profit | cumulative (after $1,062 startup) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | $268 | -$24 | -$1,086 |
| 2 | 1 | $445 | -$9 | -$1,095 |
| 3 | 1 | $536 | -$2 | -$1,097 |
| 4 | 1 | $445 | -$9 | -$1,107 |
| 5 | 0 | $177 | -$31 | -$1,137 |
| 6 | 0 | $177 | -$31 | -$1,168 |
| 7 | 0 | $268 | -$24 | -$1,192 |
| 8 | 1 | $712 | $12 | -$1,180 |
| 9 | 2 | $889 | $26 | -$1,154 |
| 10 | 2 | $889 | $26 | -$1,128 |
| 11 | 1 | $536 | -$2 | -$1,130 |
| 12 | 1 | $536 | -$2 | -$1,132 |

- **Year 1 operating profit: -$70** on $5,877 of revenue.
- After the $1,062 startup spend: -$1,132.
- Startup money earned back: not within year 1.
- Cash you need before it pays for itself: **$1,192**.

## What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 3% | 1 | -$70 |
| Price -10% | -8% | never | -$658 |
| Volume -20% | 2% | 1 | -$164 |
| Unit costs +15% | -11% | never | -$881 |

## Red flags

- Year 1 loses money on operations (-$70).
- The startup spend is not earned back within year 1.
