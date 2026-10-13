# Vouch: pricing (both sides)

Date: 2026-10-13. Inputs: `applicants/pricing-curve.md`, `reviewers/pricing-curve.md` (50 simulated buyers each), `competitors.md`, the fee facts below. No `numbers.json` exists yet, so the margin math here is done by hand from stated facts only; the CFO should re-run it with real costs.

Simulated price answers pick what to test. They are not proof.

**Fact base used for every margin line:** Stripe 2.9% + $0.30 per charge. Today's splits: standard $15 (reviewer $12), direct alum $25 (reviewer $20), Express +$10 (all to reviewer), cover letter / cold DM audit +$10 (reviewer $8), V2 revision check +$5 (reviewer $4, paid only when the re-review is done). The only known fixed cost is Vercel Pro at about $20 a month. Stripe does not return its fee when a charge is refunded under standard pricing (assumption to confirm on the account).

## Recommendation in one look

| | today | recommended |
| --- | ---: | ---: |
| Applicant price, standard review | $15 | **$19** |
| Reviewer pay, standard review | $12 | **$14** |
| Vouch keeps before Stripe | $3.00 (20%) | $5.00 (26%) |
| Stripe fee | $0.74 | $0.85 |
| **Vouch net per standard order** | **$2.27** | **$4.15** |
| Orders a month to cover Vercel Pro ($20) | 9 | 5 |

Direct alum stays $25 / $20 for now (net $3.98). Recommended change to Express: split the $10 as $9 to the reviewer and $1 to Vouch, because today every Express order costs Vouch an extra $0.29 in Stripe fees on money it does not keep.

---

## Side 1: applicants (what students pay)

### Step 1: what buyers said

| point | price | meaning |
| --- | ---: | --- |
| PMC | $5.08 | below this, too many think it is too cheap to be good |
| OPP | $5.10 | least resistance either way |
| IPP | $10.07 | as many call it a bargain as call it expensive |
| PME | $24.95 | above this, too many will not buy |

Acceptable range **$5.08 to $24.95**. Median answers: too cheap $3, bargain $8, getting expensive $20, too expensive $30.

Counted from the 50 answers (how many named each price "too expensive"):

| price | say "too expensive" | say "getting expensive" | of the 17 buyers, say "too expensive" |
| ---: | ---: | ---: | ---: |
| $15 | 5 | 10 | 0 |
| $17 | 5 | 10 | 0 |
| $19 | 5 | 11 | 0 |
| $22 | 8 | 28 | 0 |
| $25 | 16 | 50 | 0 |

Reading: moving from $15 to $19 adds no one to the "too expensive" group and one to "getting expensive". The cliff is between $19 and $22, and $25 sits on the PME. The low OPP ($5.10) comes from the 14 buyers under $5,000 a year, who bought at 0% even at $15; they are not the market at any price that pays a reviewer.

### Step 2: what competitors charge (one human resume review)

| competitor | price | what it includes |
| --- | ---: | --- |
| Gumroad seller (YJ Help) | $33 (unverified) | self-described reviewer, about 48h |
| Prepfully | from $79 ($20 off first) | async review by "people who actually hire", about 72h |
| Simplify | $129 | 45-minute recruiter call |
| WSO | $197 (unverified) | finance resume edit |
| Leland coach | $490 | 2h markup plus call |
| Career center, Reddit, ChatGPT | $0 | generic, not company-specific |

At $19 Vouch is still under the cheapest paid option by about $14 and under the cheapest verified-on-page option (Prepfully) by $60. The real comparison for many students is $0, which is why the extra $4 has to come with something free options cannot give (a named-company insider, a quality guarantee, a revision check), not just a higher number. That is the offer's job (see `offer.md`).

### Step 3: what the business keeps (the take-rate math)

| option | applicant pays | reviewer gets | Vouch before Stripe | Stripe | Vouch net | take |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Today: standard | $15 | $12 | $3.00 | $0.74 | **$2.27** | 20% |
| Candidate | $17 | $13 | $4.00 | $0.79 | $3.21 | 24% |
| **Recommended: standard** | **$19** | **$14** | **$5.00** | **$0.85** | **$4.15** | 26% |
| $19 with pay held at $12 | $19 | $12 | $7.00 | $0.85 | $6.15 | 37% |
| Candidate | $22 | $16 | $6.00 | $0.94 | $5.06 | 27% |
| Direct alum (today) | $25 | $20 | $5.00 | $1.02 | $3.98 | 20% |
| Standard + Express (today's split) | $25 | $22 | $3.00 | $1.02 | $1.98 | 12% |
| Recommended + Express ($9 / $1 split) | $29 | $23 | $6.00 | $1.14 | $4.86 | 21% |

Why not keep pay at $12 and pocket $6.15: a 37% take is well above what reviewers can see elsewhere (Leland and Topmate start at 20%, Wyzant keeps 25% plus a fee). A 26% take is in line with those. The extra $2 to reviewers also moves the pay above the reviewer panel's "low" median (see side 2).

Known costs not in this table: acquisition cost per student, refunds and guarantee claims (modelled in `offer.md`), support time. The CFO must add these.

### Step 4: the decision

**Price: $19 for a standard review.** It sits inside the acceptable range ($5.08 to $24.95), above the IPP ($10.07), below the median "getting expensive" answer ($20), and adds no "too expensive" answers versus $15 in the panel. It is less than a quarter of Prepfully's $79. It gives Vouch $4.15 net per order versus $2.27 today, an 83% increase, which the board asked for ("show positive margin per order" and "test a higher-priced bundle").

**The ladder (good / better / best):**

| rung | what it is | price | reviewer | Vouch net | reason to step up |
| --- | --- | ---: | ---: | ---: | --- |
| Good: Insider Read | 48h review by a verified reviewer at your target company: 3+ pinned comments and spoken feedback as text | $19 | $14 | $4.15 | the base |
| Better: Insider Read + Revision Check | the same, plus the same reviewer checks your revised resume (the V2 add-on, bundled) | $24 | $18 if the revision is sent, $14 if not | $5.00 used, $9.00 unused | you find out if your fixes worked, from the same person, in one checkout (one $0.30 fee instead of two) |
| Best: Pick Your Insider | you choose the reviewer from their card (alias, company, role tags, turnaround), plus revision check, plus cover letter or cold DM audit | $40 | $32 | $6.54 (if revision used) | you pick who reads it, and your outreach message gets the same insider read |

Express (24h) is an add-on to any rung at +$10 (recommended split $9 / $1). Every rung uses add-ons that exist today; the bundles are a checkout change, not a new product. The $24 and $40 prices are simply the sum of today's add-on prices on the new $19 base ($40 uses the direct $25 base), so no rung is an invented anchor.

Check: $24 is just under the PME ($24.95) for the standard product; $40 is above it. The Best rung is for the "pays for an edge" group (75% bought at $15) and should be judged on its own take-up, not on the panel curve, which only asked about one review.

**Opening offer (real end date, no fake anchor):** the Revision Check is included in the $19 Insider Read for orders placed **through November 30, 2026, or the first 150 orders, whichever comes first.** After that the revision check is the existing +$5 add-on (a price that is already charged today, so it is not a made-up "was" price). Cost: the reviewer's $4 is paid only when a revised resume is actually sent, so at an estimated 50% use Vouch nets about $2.15 per launch order instead of $4.15 (estimate; $2.95 at 30% use, $1.35 at 70%). Rules: print the end date on the page before launch and never extend it; if launch slips past November 1, move the date before publishing, not after. This is a bonus, not a discount, so it does not teach buyers to wait for a lower price.

**What to test with real buyers (two prices):**

1. **$15 (reviewer $12) vs $19 (reviewer $14)** for the standard review. Two landing pages with real Stripe checkout at the pilot campus, traffic split by link (alternate the link posted in each club or class channel, same week, same copy apart from price). Decision rule from the math: $19 wins on net per visitor unless its paid conversion is below 55% of the $15 page's ($2.27 / $4.15). Aim for at least 100 visitors per page before deciding; with fewer, treat the result as a direction, not an answer.
2. Watch the Better rung's take-up at $24 on the $19 page. If under 10% pick it after the launch offer ends, fold the revision check back into an add-on only.

### Top three price objections from the applicant panel (verbatim, for marketing)

1. "$15 is a lot when Reddit and the career center are free. I'd rather spend an hour on r/resumes and ask the career center for a free review than pay $15 to a stranger who may not even be at the company I want." (P002)
2. "$15 is a lot for me when I'm already spending money on Premium and delivery, and Reddit and the career center are free. I'd need to believe one review gets me a real answer from someone at the company." (P001)
3. "ChatGPT already reviews my resume for free, and $15 is a real chunk of what I make in a month." (P038)

All three compare against free, not against Prepfully. The answer is what free cannot give: a verified person at the named company, and a redo if the review is thin. Several price objectors also asked for a guaranteed referral or reply; Vouch cannot promise that (referrals are never sold and cannot be guaranteed), and marketing must not imply it.

---

## Side 2: reviewers (what Vouch pays per review)

For reviewers every "price" answer is pay per review, so the curve reads in reverse: low numbers are the problem.

### Step 1: what reviewers said

| point | pay | meaning for reviewers |
| --- | ---: | --- |
| PMC | $7.87 | below this, too many say the pay is so low they would never do it |
| OPP | $8.08 | least resistance either way |
| IPP | $19.91 | as many call the pay "low but would do a few" as "generous" |
| PME | $39.79 | above this, too many find it suspicious |

Acceptable pay range **$7.87 to $39.79**. Medians: never-do-it $5, low-but-would-do $12, generous $25, suspicious $60.

| pay | say "too low to ever do" | say "low, but would do a few" |
| ---: | ---: | ---: |
| $10 | 0 | 42 |
| $12 (today) | 0 | 30 |
| $14 | 0 | 13 |
| $16 | 0 | 4 |
| $20 | 0 | 4 |
| $25 | 0 | 0 |

Reading: nobody calls $12 too low, and only 2 of 38 reviewer passes gave pay as the reason. 33 of 38 passes are about employer permission and putting a work email into a side platform. **Pay is not the main blocker; employer risk is.** Raising pay will not fix that; the reviewer offer has to (see `offer.md`).

### Step 2: what other platforms pay

Leland: coach keeps about 80% at first, rising to 95%. MentorCruise: about 16.6% average take. Topmate: 10% to 20%. Wyzant: tutor keeps 75%, plus a 9% fee on lessons. None pays for a 15-minute async task, so per-hour comparison is loose. At $14 for about 15 minutes, the reviewer earns about $56 an hour ($80 an hour on a $20 direct pick).

### Step 3 and 4: decision

**Reviewer pay: $14 per standard review** (from $12). It is a 26% take on $19, in line with the platforms above, and moves 17 of the 30 reviewers who called $12 "low" above their "low" answer. It stays below the IPP ($19.91), so it is not "generous" to most of the panel, and that is fine: the reviewers who bought were students back from internships (39% buy rate), and they bought at $12. **Direct pick stays $20** (close to the IPP). Revision check $4, cover letter $8, Express $9 (recommended; $10 today).

Alums 4 to 8 years in (0 of 7 bought) asked for about $25 or more. Do not chase them on price at launch: supply should come from returning interns first, as the board said.

**Test with real reviewers:** two sign-up pages at the pilot campus, $12 vs $14 shown as the standard pay, measured on "verified and completed a first review within 14 days". If $14 does not lift completion, the $2 goes back to Vouch's margin (net $6.15 per order at $19) and the reviewer pitch leads on the privacy answers instead.

### Top reviewer objections about pay (verbatim)

1. "At $12 for 15 minutes of reviewing, plus speaking into a browser, it's not worth switching my habit to a job board." (P012, wanted about $25)
2. "I'm at a job that pays about $107k, so $12 for 15 minutes of work is less than I'd earn for my own time." (P046, also asked to type instead of speak)
3. "Fifteen minutes for $12 is not worth it when I already make good money, and I'd have to put my work email into a site that reviews résumés for my own company." (P001: pay plus employer risk)

## For the CFO

Use: standard $19 (reviewer $14), Better $24 (reviewer $14 plus $4 if the revision is sent), Best $40 (reviewer $32 if all used), Express +$10 (reviewer $9, recommended), launch bonus cost about $2 per order through November 30, 2026 or 150 orders (estimate, 50% use), guarantee cost from `offer.md`. Replace every estimate with pilot data.
