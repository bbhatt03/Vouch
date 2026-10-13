# Vouch · Business plan

**Verdict: Not yet**

- ✓ Each order earns $1.52 before fixed costs (8% contribution).
- ✗ Year 1 operating LOSS: $70.
- ✓ Break-even is 1 orders a day against a capacity of 3.0.
- ✓ 17 of 50 simulated buyers buy (34%, the bar is 25%).

| key number | |
| --- | ---: |
| Price | $19.00 a order |
| Profit margin at plan | 3% per order |
| Break-even | 1 orders a day |
| Year 1 operating profit | $-70 |
| Startup spend | $1,062 |
| Cash needed before it pays for itself | $1,192 |
| Startup money earned back | not in year 1 |
| Buyer panel | 17 buy · 33 pass |

## The idea

- What it is: a two-sided, peer-to-peer resume review marketplace: students pay a flat fee to have their redacted resume reviewed by verified students and alumni who work (or intern) at the companies they are targeting, and those reviewers get paid per review.
- Who it is for: (1) Applicants: US college students and recent grads recruiting for internships and new-grad roles (tech, finance, consulting first) who are tired of cold LinkedIn DMs that go unanswered. (2) Reviewers: students with an internship and alumni with a verified work email at a target company who want flexible side income.
- What it sells, at what price: a 48-hour resume review for $15 flat (reviewer keeps $12, Vouch keeps $3). Add-ons: Direct Alum Selection $25 instead of $15 (reviewer $20), Priority Express 24h +$10 (all to reviewer), Cover letter / cold DM audit +$10 (reviewer $8), V2 re-review +$5 (reviewer $4). Reviewers earn $48 to $80 an hour at about 15 minutes per review.
- Where and how: online web app (built, running locally, not yet launched). Applicants find it through campus channels and word of mouth; delivery is asynchronous: the resume is auto-redacted in the browser, a verified reviewer drops pin comments and dictates spoken feedback, payment is held by Stripe and paid out to the reviewer on submission, automatic refund if the 48h deadline is missed. A reviewer can flag a high-potential candidate; if the applicant accepts, both identities unlock and a chat opens (a path to an organic referral; referrals are never sold).
- Budget and constraints: founder is a student building solo; the product is already built. Launch budget not stated. Infrastructure runs on free tiers at launch (Supabase, Resend, Vercel; Vercel Pro about $20/month for commercial use), plus Stripe fees (2.9% + $0.30 per charge). Reviewer supply is limited to work-email domains on a curated company list.

## Summary

**Verdict (computed by compile.py): Not yet.** One check fails: year 1 makes an operating loss of $70. What has to change: the money each order leaves. At $1.52 per $19 order, the business only works if per-order costs fall. Three changes, each run through the CFO tool, would turn year 1 positive on their own: reviewer pay held at $12 if the pay test allows it (+$552), a 5% quality-claim rate instead of 10% (+$162), or staying on Supabase's free tier until volume justifies Pro (+$230). Reviewer pay at $12, 5% claims and monthly payouts together reach +$836. Which skill changes it: `/founder-pricing` (reviewer pay test), `/founder-ops` (claims and payouts), then `/founder-cfo` re-run with the November test's real numbers.

**What it is.** Vouch is a built (not launched) web app where US college students and recent grads pay $19 for a resume review, within 48 hours, by a student or alum verified by work email at the company they are applying to. Reviewers are paid $14 per review.

**The three numbers.** Profit margin at plan: 3% ($1.52 contribution per order). Break-even: 0.99 orders a day (the tool shows 1), about 30 a month. Year 1: operating loss of $70 on $5,877 of revenue; -$1,132 after $1,062 of startup spend. All volumes are estimates (`cfo-sources.md`).

**Panel and board.** The buy-rate check uses the **applicant panel**, copied to `panel/` because applicants are the paying side: 17 of 50 simulated buyers buy (34%), led by recent grads (50%), upperclassmen (45%) and buyers who pay for an edge (75%); free-only and AI-first students bought at 0%. A re-test of the improved offer at $19 held 3 of 20, the same as the old pitch at $15 on the same personas. The **reviewer panel** (supply side, kept separate in `reviewers/`) signed up at 24% (12 of 50), 39% among students back from internships, and most who passed named employer permission or work-email exposure (33 of 38 per `offer.md`); its re-test fell to 2 of 20. The board (3 fund-if, average 5.0/10) and both panels agree: supply and employer attitude are the first risk, and "a review is not a referral" caps demand. Where they differ: the board saw a thin take; the panel says the price can rise to $19 without losing buyers. Neither covered Stripe Connect's own fees, which the CFO added and which cut the margin from the $2.61 in `offer.md` to $1.52.

**Biggest risk and the response.** Reviewer supply: a buyer whose company has no reviewer is refunded and gone, and employer worry blocks most reviewers. Response: recruit returning interns first, give every reviewer the employer-policy checklist, list only companies with an active reviewer, and test a verification path that does not need a current work email if supply falls short.

**What the founder needs.** About $1,192 in cash before it pays for itself (the $1,062 startup spend, mostly an estimated $500 legal review, plus early monthly losses). The launch budget is an open question. The first step is the November 9 to 22 paid pilot, with this success line: at least 12 paid orders at $19 from at least 150 checkout-page visitors (8%+), 10+ reviewers verified across 8+ companies, every order on time or refunded, fewer than 2 claims per 10 orders.

**This week:** message 30 students back from internships at your campus about reviewing (supply first), and run the USPTO check on "Vouch".

The panel is simulated buyers and the numbers are projections; real customers and real quotes confirm them. Not financial, legal or tax advice.

## What the board said

### The vote
**3 FUND IF, 0 FUND, 0 PASS.** Average score **5.0 / 10** (Product 6, Offers 5, Monopoly 4).

Memos: [Offers lens](board/offers.md) · [Monopoly lens](board/monopoly.md) · [Product lens](board/product.md)

### Risks more than one member raised (most dangerous first)
1. **Reviewer supply and retention are unproven** (all three). An applicant who targets a company with no active reviewer waits, gets refunded and does not come back. Reviewers returning for a second and third review is unmeasured.
2. **Distribution and acquisition cost are unknown, and the take is thin** (Offers, Monopoly). Vouch keeps $3 of $15 before Stripe's 2.9% + $0.30. That leaves very little to pay for acquiring a student.
3. **Employer attitude toward paid reviewing is unknown** (all three). If target companies object, supply disappears at the source.
4. **No recourse for a bad review** (Offers, Product). The guarantee covers speed, not quality, and there are no ratings or admin override yet.
5. **The dream outcome is a referral, but Vouch sells a review** (Offers, Product). The referral path is a by-product, and the product does several things at once.

### Where the members disagree
- **Product vs Offers on the add-ons.** The Product lens wants the add-ons cut for launch (focus on one thing). The Offers lens wants them stacked into a higher-priced named bundle so the offer does not rest on being cheap.
- **The referral unlock.** The Product lens sees it as a possible second product that dilutes focus. The Offers lens sees it as part of the dream outcome. The Monopoly lens sees it as a disintermediation risk (pairs leave the platform).
- **Where the moat is.** The Monopoly lens sees a latent network effect in verified reviewers per company. The Offers lens sees commoditisation risk at $15.

### Conditions checklist (the rest of the pack tests these)
- [ ] Pick one narrow beachhead (one or two campuses, a short company list) and show a supply/demand ratio there. *(launch)*
- [ ] Run a paid pilot with real students: conversion, repeat purchase, reviewer retention. *(launch)*
- [ ] Measure acquisition cost per paying applicant and show positive margin per order. *(CFO, marketing)*
- [ ] Test a higher-priced bundle and show buyers still say yes. *(pricing, offer)*
- [ ] Add a quality guarantee (re-review or refund when rated unhelpful) and minimal ratings plus an admin override before wider launch. *(offer, ops)*
- [ ] Measure real review time and speech-capture failure rate across browsers; add a fallback. *(ops)*
- [ ] Get a written read on employer policies toward paid reviewing at the first target companies. *(ops)*
- [ ] Choose the one thing in one sentence and test it on ten students. *(brand, marketing)*
- [ ] Plan to keep matched pairs on-platform after the chat unlocks. *(offer)*
- [ ] Name the compounding asset (verified reviewers per company) and the metric that shows it growing. *(plan)*

### The strongest version the board can see
A campus-by-campus marketplace that does one thing: **honest, spoken resume feedback from a verified insider at the exact company you are applying to, within 48 hours.** It launches at one or two schools with only the companies where it already has active reviewers, so every order is filled fast. The reviewer side is recruited first, from students coming back from internships, because supply is the constraint, not demand. The price is anchored on the outcome (an insider read plus a re-review), not on being cheaper than a $300 service. The referral path stays as a reason to choose Vouch, not as the product. This differs from the pitch mainly in scope: fewer companies, fewer add-ons at launch, and supply-first.

## The competition

Public sources only; every fact linked. Items I could not verify are marked UNVERIFIED. Full rows: `competitors.csv`.

### 1. Table (applicant side, most direct first)

| Competitor | Type | Price, comparable item | Their line | Rating / reviews |
| --- | --- | --- | --- | --- |
| [Prepfully expert review](https://prepfully.com/resume-review) | Direct | From $79, $20 off first; async, avg turnaround about 72h | "Get Reviewed By People Who Actually Hire." | 4.8 on-site, no count; [Trustpilot](https://www.trustpilot.com/review/prepfully.com) 4.3 / 149 |
| [Simplify resume review](https://simplify.jobs/services/resume) | Direct | $129 for 45-min recruiter call (0-4 yrs) | "Get your resume fixed by a recruiter." | 4.77 on-site, no count; [Trustpilot](https://www.trustpilot.com/review/simplify.jobs) 2.9 / 20 (whole product) |
| [WSO finance resume review](https://www.wallstreetoasis.com/career-services/resume-review-edits) | Direct | $197 entry tier, UNVERIFIED (from [search result](https://www.wallstreetoasis.com/career-services/resume-review-edits); page returned 403; may be stale) | not captured | [Trustpilot](https://www.trustpilot.com/review/wallstreetoasis.com) 4.3 / 622 (whole company) |
| [Leland coach package](https://www.joinleland.com/ashley-beeler/p/pe-resume-review-to-land-an-interview) | Direct | $490 for 2h (1h markup + 1h call); coach not taking clients | not captured | 5.0 / 4 (that package) |
| [Gumroad reviewer (YJ Help)](https://yjhelp.gumroad.com/l/resumereview) | Direct | $33, UNVERIFIED (search snippet only; fetched listing showed title "Resume/CV Review (~48-Hour Turnaround)") | none | none shown |
| [Topmate listings](https://www.topmate.io/) | Direct | Sample: Rs 1,499 for 30 min (Topmate's own example, not a real creator price) | "SELL WHAT YOURPEOPLE ASK FOR" | none shown |
| [Resume Worded (AI)](https://resumeworded.com) | Indirect | Pro about $49/mo or $229/yr per [third party](https://www.loopcv.pro/directory/resume-worded/), UNVERIFIED; free tier | "Improve your resume and LinkedIn profile" | 4.8 / [3,004 Trustpilot](https://www.trustpilot.com/review/resumeworded.com) |
| [TopResume](https://www.aarp.org/resume) | Indirect | $149 writing package (AARP partner page); not a review | not captured | [Trustpilot](https://www.trustpilot.com/review/topresume.com) 4.2 / 14,412 |
| [LinkedIn Premium Career](https://premium.linkedin.com/careers/career) | Indirect | $39.99/mo per search result of LinkedIn's plans page (UNVERIFIED on fetch); [5 InMails/month](https://premium.linkedin.com/careers/compare-plans) | not captured | n/a |
| [University career centers, e.g. UMD](https://careers.umd.edu/meet-us/resume-reviews) | Substitute | Cost not stated on page; typically free (UNVERIFIED) | "Free(?) resume reviews from the University Career Center: drop in or book through Handshake." | n/a |
| [Reddit r/resumes](https://gummysearch.com/r/resumes/) | Substitute | $0; about 1.3M members (third-party count; Reddit blocked direct fetch) | "Get help with your resume!" | n/a |

Not researched (no evidence collected): friends/cold DMs as a priced option, Fiverr gigs (could not confirm review-gig prices), AI tools beyond Resume Worded and Jobscan.

### 2. Price for a single human resume review

Comparable set: Gumroad $33 (UNVERIFIED) / Prepfully $79 / Simplify $129 / WSO $197 (UNVERIFIED) / Leland $490 (2h package, includes a call).

- Low: $33. Median: $129. High: $490.
- If only verified-on-page prices are used (Prepfully, Simplify, Leland): $79 / $129 / $490.
- Vouch at $15 is below the lowest comparable by more than half; the $25 alum-selected tier is still below all.
- Free alternatives exist (career centers, Reddit), so the real comparison for many students is $0.

### 3. Positioning map (axes: price per review vs. reviewer is verified at a named target company)

```
 high price
   |  Leland $490 (coach, any company)
   |  WSO $197 (finance pros)        Simplify $129 (recruiter)
   |  Prepfully $79 (recruiters/hiring managers; company-specific availability varies)
   |  Gumroad $33 (self-claimed peer)
   |  VOUCH $15 / $25 (peer or alum, work email at target company)  <- empty corner: cheap + verified insider
   |  AI tools (Resume Worded sub), LinkedIn InMail $40/mo (access, not feedback)
   |  Career center / Reddit $0 (no company-specific insider)
 low price
        generic reviewer  ------------------------>  target-company insider
```

I did not confirm that Prepfully lets a buyer filter for a specific target employer; it says reviewers "actually hire" ([source](https://prepfully.com/resume-review)). The "cheap + verified insider" corner is empty only among the competitors I found.

### 4. Complaints, ranked (small samples; counts are from the visible Trustpilot page text, not the full review set)

1. Billing, refunds, surprise charges: TopResume 3 of 5 visible 1-star reviews ("refused to refund my money", [source](https://www.trustpilot.com/review/topresume.com)); Jobscan 3 of 4 ([source](https://www.trustpilot.com/review/www.jobscan.co)); Simplify refund denial and post-cancel billing in 3+ reviews ("refused to refund, even though there is no refund policy in place on their website", [source](https://www.trustpilot.com/review/simplify.jobs)). Strong theme across adjacent tools. Note these are subscription/writing products, not one-off peer reviews.
2. Generic or incomplete work: TopResume 4 of 5 visible 1-star ("my résumé was never properly completed", [source](https://www.trustpilot.com/review/topresume.com)); Resume Worded's Trustpilot AI summary cites "editing limitations" and repetitive suggestions, no counts ([source](https://www.trustpilot.com/review/resumeworded.com)). Thin for WSO: one forum user called it a waste because the reviewer "mostly reworded" text, from a search summary I could not open.
3. Coach reliability: Prepfully 2 of 3 visible low reviews ("The coach didn’t arrive for session", [source](https://www.trustpilot.com/review/prepfully.com)). Thin (under 3).
4. Price: Prepfully 1 review calls a $150 session "exorbitantly expensive"; Simplify 1 "Too expensive". Thin.
5. Slow support: Simplify "My last bug email took 9 days to get a response."; thin.

Leland has no Trustpilot reviews ([page](https://www.trustpilot.com/review/joinleland.com)), so no complaint data.

### 5. The gap

What the evidence supports: nobody I found sells an asynchronous, per-resume review by a verified insider at a named target company for under about $30. The cheapest option is a self-described Gumroad seller at $33 (unverified), then Prepfully at $79. Vouch's design (Stripe-held payment, automatic refund at 48h, work-email verification) answers the two most repeated paid-product complaints: billing/refund fights and no-shows/low-effort work (themes 1 to 3). That is a defensible, modest gap.

What it does not prove: that students will pay $15 versus using free career centers and Reddit; I found no evidence of demand at this price. Also Prepfully already has async written reviews and "20k+ sessions" ([source](https://prepfully.com/resume-review)), so the gap is price and verified-employer specificity, not format. Complaints are thin samples, and the complaint themes mostly come from other product types.

### 6. The threat

- Fastest copier: Prepfully. It has the reviewer pool (1,800+ coaches by its own claim), the async written product, and a first-review discount. Adding a student-priced tier or an employer filter is a small change. The price gap ($79 vs $15) is its main reason not to, since it pays coaches more.
- Next: Topmate and Leland coaches can list a $15 resume review today with no build; Handshake has the student distribution (booking surface for career centers) and could add peer reviews, though I saw no sign of this.
- Defensive question: Vouch's moat is verified supply on a curated company list and campus distribution, not the software.

### Reviewer side: what platforms pay mentors

| Platform | Take rate / payout | Source |
| --- | --- | --- |
| Leland | 20% + ~3% Stripe on first $5k with a client, falling to 5% at $25k+; coach-referred clients 5%; payouts on 1st and 15th | [help center](https://intercom.help/leland-coach-support-hub/en/articles/11101594-how-expert-payouts-work) |
| MentorCruise | 16.6% global average; 20% markup on mentor price, min $20 on small plans; one-off sessions flat $9 to $39; mentor plans listed $120 to $600/mo | [help](https://help.mentorcruise.com/articles/what-fees-does-mentorcruise-take/), [site](https://www.mentorcruise.com/) |
| Topmate | 10% own link, 20% via marketplace | [site](https://www.topmate.io/) |
| Wyzant (tutoring) | Tutor keeps 75%; also a 9% service fee on lessons | [help](https://support.wyzant.com/tutors/tutor-payments/what-is-the-fee-structure-for-tutors-listed-on-wyzant/) |
| ADPList | Free sessions; some mentors charge; no mentor payout model stated | [guide](https://adplist.org/guides/best-mentorship-platforms) |

Not found: Prepfully coach payouts (search returned nothing relevant).

Takeaways for Vouch: its 20% ($3 of $15) matches Leland's opening rate and Topmate's marketplace rate. Stripe's 2.9% + $0.30 on $15 is about $0.74, so Vouch nets about $2.27 per base review. Reviewer pay of $12 for about 15 minutes ($48/hr) is not comparable to hourly tutoring pay; I did not find tutor wage figures. These platforms pay for longer live sessions; none I found pays for a 15-minute async task, which makes Vouch's reviewer offer a different shape.

## The buyer panel

**17 buy · 33 pass** (34% buy) out of 50 simulated buyers. Seed 11, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

### By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Recent grad still job hunting | 12 | 50% |
| Upperclassman recruiting for full-time | 20 | 45% |
| Underclassman hunting a first internship | 18 | 11% |

### By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Pays for an edge | 8 | 75% |
| Deadline-driven | 8 | 62% |
| Referral hunter | 7 | 43%  (thin) |
| Cold-DM grinder | 10 | 30% |
| Free-only | 10 | 0% |
| AI-first | 7 | 0%  (thin) |

### By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $5,000 to $24,000 | 19 | 47% |
| $24,000 and up | 17 | 47% |
| under $5,000 | 14 | 0% |

### Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 13 | "I don't want to upload my resume to a random site, and ChatGPT already checks my resume for free. Paying $15 to have a stranger with a work email read it doesn't feel worth the risk." (P009) · "I have no money and I'd be paying $15 to a stranger on the promise they work at the company I want. The verified work email helps, but I still can't tell if they're any good or if they'll give me something useful in 48 hours." (P010) |
| need | 7 | "I'm not short on resume feedback, I'm short on people who will actually answer me. A $15 review from someone at the company doesn't get me a referral, and the referral is what I need, so I'd rather keep that $15 for coffee with an alum." (P003) · "I'd rather pay nothing and run my resume through ChatGPT, which gives me a score in seconds. A reviewer's comments are nice, but a review isn't a referral, and the referral is what I actually need to get past the resume pile." (P007) |
| price | 6 | "$15 is a lot for me when I'm already spending money on Premium and delivery, and Reddit and the career center are free. I'd need to believe one review gets me a real answer from someone at the company." (P001) · "$15 is a lot when Reddit and the career center are free. I'd rather spend an hour on r/resumes and ask the career center for a free review than pay $15 to a stranger who may not even be at the company I want." (P002) |
| timing | 4 | "I like the idea of a real person at the company looking at my resume, but my deadlines are usually a day or two away when I actually start worrying about it. A 48-hour wait is too slow for that, and I can't pay $15 for something that might show up after I've already submitted." (P005) · "48 hours is too slow, my deadline is tomorrow. I already get free help from the career center, Reddit and friends, and I don't pay for career help." (P023) |
| habit | 3 | "I already get free help from my career center and Reddit, and ChatGPT reviews my resume in a minute. Paying a stranger $15 for a resume review feels like something I'd only do if the career center wait became a real problem." (P006) · "I only use free stuff. The career center and my friend who interned at a big tech company cover most of what I need, and $15 for someone to read my resume feels like paying for something I can get for free. If I did pay, the 48 hours would be too slow anyway since my deadlines are close." (P022) |

### Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |
| need | 15 | "Referrals are the thing that actually gets me interviews, and $15 is less than I spend on delivery in a week. If the reviewer really works at the company I'm going after, that's worth paying for once." (P011) · "I'm applying to a bunch of new-grad roles right now and I always fix my resume the night before something closes. Having someone who actually works at the company look at it for $15 is worth it compared to guessing." (P015) |
| trust | 1 | "I already pay for prep courses when they might give me an edge, and $15 for a review from someone inside a company I'm targeting is cheap next to that. Right now I have no way to get that kind of insider read on my resume." (P021) |
| timing | 1 | "I'm trying to land an internship and a real person at the company looking at my resume is more useful than another round of me guessing. $15 for one review is a reasonable gamble if it comes back fast enough to matter." (P034) |

### What would flip a no

- A free first review or a refund-backed guarantee that the reviewer will actually reply to me or refer me.
- A free trial or a money-back guarantee I can see before paying, or proof that the reviewer actually got hired through this kind of review.
- A guarantee that the reviewer will refer or at least reply to a cold message from me, or a clear rule that a review leads to a real introduction.
- A free first review, or proof that the reviewer's feedback got me an interview or a referral I wouldn't have gotten otherwise.
- A guaranteed same-day or 24-hour turnaround at $15, or a free sample review from an alum at the company I'm targeting.
- A free first review, or a real sample of a reviewer's comments on a resume like mine before I pay anything.
- A verified reviewer at my target company who will actually refer me, or a clear promise that a strong review leads to a referral before I pay.
- A free first review, or a guarantee that I get a real referral or an interview call, not just feedback.
- A clear written statement of who can see my resume and that it is deleted after the review, plus a sample review I can read before paying.
- Being able to see the reviewer's background and a sample review from someone at my target company, so I know what I'd get before I pay.
- A clear promise that a verified employee at my target company will refer me if the review goes well, or a money-back guarantee tied to getting a referral rather than just feedback.
- Seeing the reviewer's verified role, team and tenure, plus real past reviews from other students who got referrals or interviews from it.

Buyers say they would buy **1.1 times** in the first month on average.

50 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.

## Pricing

Date: 2026-10-13. Inputs: `applicants/pricing-curve.md`, `reviewers/pricing-curve.md` (50 simulated buyers each), `competitors.md`, the fee facts below. No `numbers.json` exists yet, so the margin math here is done by hand from stated facts only; the CFO should re-run it with real costs.

Simulated price answers pick what to test. They are not proof.

**Fact base used for every margin line:** Stripe 2.9% + $0.30 per charge. Today's splits: standard $15 (reviewer $12), direct alum $25 (reviewer $20), Express +$10 (all to reviewer), cover letter / cold DM audit +$10 (reviewer $8), V2 revision check +$5 (reviewer $4, paid only when the re-review is done). The only known fixed cost is Vercel Pro at about $20 a month. Stripe does not return its fee when a charge is refunded under standard pricing (assumption to confirm on the account).

### Recommendation in one look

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

### Side 1: applicants (what students pay)

#### Step 1: what buyers said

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

#### Step 2: what competitors charge (one human resume review)

| competitor | price | what it includes |
| --- | ---: | --- |
| Gumroad seller (YJ Help) | $33 (unverified) | self-described reviewer, about 48h |
| Prepfully | from $79 ($20 off first) | async review by "people who actually hire", about 72h |
| Simplify | $129 | 45-minute recruiter call |
| WSO | $197 (unverified) | finance resume edit |
| Leland coach | $490 | 2h markup plus call |
| Career center, Reddit, ChatGPT | $0 | generic, not company-specific |

At $19 Vouch is still under the cheapest paid option by about $14 and under the cheapest verified-on-page option (Prepfully) by $60. The real comparison for many students is $0, which is why the extra $4 has to come with something free options cannot give (a named-company insider, a quality guarantee, a revision check), not just a higher number. That is the offer's job (see `offer.md`).

#### Step 3: what the business keeps (the take-rate math)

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

#### Step 4: the decision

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

#### Top three price objections from the applicant panel (verbatim, for marketing)

1. "$15 is a lot when Reddit and the career center are free. I'd rather spend an hour on r/resumes and ask the career center for a free review than pay $15 to a stranger who may not even be at the company I want." (P002)
2. "$15 is a lot for me when I'm already spending money on Premium and delivery, and Reddit and the career center are free. I'd need to believe one review gets me a real answer from someone at the company." (P001)
3. "ChatGPT already reviews my resume for free, and $15 is a real chunk of what I make in a month." (P038)

All three compare against free, not against Prepfully. The answer is what free cannot give: a verified person at the named company, and a redo if the review is thin. Several price objectors also asked for a guaranteed referral or reply; Vouch cannot promise that (referrals are never sold and cannot be guaranteed), and marketing must not imply it.

---

### Side 2: reviewers (what Vouch pays per review)

For reviewers every "price" answer is pay per review, so the curve reads in reverse: low numbers are the problem.

#### Step 1: what reviewers said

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

#### Step 2: what other platforms pay

Leland: coach keeps about 80% at first, rising to 95%. MentorCruise: about 16.6% average take. Topmate: 10% to 20%. Wyzant: tutor keeps 75%, plus a 9% fee on lessons. None pays for a 15-minute async task, so per-hour comparison is loose. At $14 for about 15 minutes, the reviewer earns about $56 an hour ($80 an hour on a $20 direct pick).

#### Step 3 and 4: decision

**Reviewer pay: $14 per standard review** (from $12). It is a 26% take on $19, in line with the platforms above, and moves 17 of the 30 reviewers who called $12 "low" above their "low" answer. It stays below the IPP ($19.91), so it is not "generous" to most of the panel, and that is fine: the reviewers who bought were students back from internships (39% buy rate), and they bought at $12. **Direct pick stays $20** (close to the IPP). Revision check $4, cover letter $8, Express $9 (recommended; $10 today).

Alums 4 to 8 years in (0 of 7 bought) asked for about $25 or more. Do not chase them on price at launch: supply should come from returning interns first, as the board said.

**Test with real reviewers:** two sign-up pages at the pilot campus, $12 vs $14 shown as the standard pay, measured on "verified and completed a first review within 14 days". If $14 does not lift completion, the $2 goes back to Vouch's margin (net $6.15 per order at $19) and the reviewer pitch leads on the privacy answers instead.

#### Top reviewer objections about pay (verbatim)

1. "At $12 for 15 minutes of reviewing, plus speaking into a browser, it's not worth switching my habit to a job board." (P012, wanted about $25)
2. "I'm at a job that pays about $107k, so $12 for 15 minutes of work is less than I'd earn for my own time." (P046, also asked to type instead of speak)
3. "Fifteen minutes for $12 is not worth it when I already make good money, and I'd have to put my work email into a site that reviews résumés for my own company." (P001: pay plus employer risk)

### For the CFO

Use: standard $19 (reviewer $14), Better $24 (reviewer $14 plus $4 if the revision is sent), Best $40 (reviewer $32 if all used), Express +$10 (reviewer $9, recommended), launch bonus cost about $2 per order through November 30, 2026 or 150 orders (estimate, 50% use), guarantee cost from `offer.md`. Replace every estimate with pilot data.

## The offer

Date: 2026-10-13. Method: the Offers lens in `.claude/skills/founder-board/lenses.md` (our summary of a published framework, not anyone's words). Inputs: both panels (`applicants/panel/results.md`, `reviewers/panel/results.md`), `competitors.md`, `board.md`, `pricing.md`, and the product as built (`docs/DESIGN.md`). No `numbers.json` yet: costs below use only Stripe 2.9% + $0.30, the reviewer splits, and Vercel Pro about $20 a month. Anything else is marked as an estimate.

**What the offer must fix, from the panels:**
- Applicants (34% buy at $15): trust in the reviewer (13 of 33 passes), "a review is not a referral" (19 of 50 mention referrals), free alternatives and ChatGPT (20 mention ChatGPT or AI), "show me a sample or a free first one" (20 of 33 passes), 48h too slow (7).
- Reviewers (24% sign-up): employer permission and work-email exposure (33 of 38 passes), "what if a student complains" (about 6), empty queue (2), pay (2).

**What is off the table:** anything that promises a referral, an interview, a reply to a cold message, or a "warm intro". Many applicants asked for exactly that (P001, P008, P011, P030, P038 and others). Vouch never sells referrals and cannot guarantee one, so the offer sells the review, says so plainly, and keeps the opt-in connect as a possibility, never a promise. Also off the table: a free first review (cost: a $14 payout per free order with no revenue, before any abuse) and any legal assurance to reviewers about their employer.

---

### Step 2: the problem list (28, both sides)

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

### Step 3: solutions, scored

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

### The applicant offer: "The Insider Read"

**The core:** a resume read by someone verified at the company you are applying to, in 48 hours: at least 3 pinned comments on your resume and spoken feedback written out as text, telling you what they would change for that company and role. Your name, email, phone and links are blacked out in your browser before anything is uploaded. **$19.**

**Bonus 1, Revision Check (kills "I'll fix it and still not know"):** send your revised resume and the same reviewer looks again. Included free through November 30, 2026, or the first 150 orders, whichever comes first; after that it is the existing +$5 add-on, or the $24 Better rung.

**Bonus 2, a real sample review (kills "show me before I pay"):** one complete, redacted example on the page, with consent. *Recommendation, needs building before it is promised.*

**Bonus 3, see the pool before you pay (kills "is anyone real at my company"):** for the company you pick, how many verified reviewers are active and their typical turnaround; companies with none are not sold. *Recommendation, needs building. Until it is built, keep the launch company list to companies with at least one active reviewer, by hand.*

**The guarantee, "Useful or redone":** two parts.
- Speed (exists today): if the review is not delivered in 48 hours (24 for Express), you are refunded automatically; the reviewer gets one reassignment first.
- Quality (new): within 3 days of delivery, if the review has fewer than 3 comments specific to your resume, or nothing tied to your target company or role, or you tell us in one line what was missing, a different verified reviewer redoes it free within 48 hours (same company when one is available). If no other reviewer can take it, you get a full refund. One claim per order. The original reviewer is still paid.

**Urgency (real only):** the launch bonus has a printed end date (November 30, 2026, or 150 orders) that is never extended. The other real clock is the buyer's own application deadline; Express exists for it. No countdown timers, no "only N spots left" unless a company's reviewer slots are actually full (the product caps each reviewer at 3 open orders, so "no reviewer free at this company right now" can be true and should be shown only when it is).

**The name:** **The Insider Read** (ladder: Insider Read $19, Insider Read + Revision Check $24, Pick Your Insider $40; see `pricing.md`).

#### What the guarantee costs (modelled before promising it)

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

#### Value equation, applicants (1 to 10)

| element | before ($15 pitch) | after | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome | 5 | 6 | Revision Check: the outcome becomes "a resume someone at the company has checked twice", stated honestly as feedback, not a referral |
| Perceived likelihood | 3 | 6 | Useful-or-redone guarantee; sample review; pool count per company; verified work email (already there) |
| Time to result | 6 | 7 | 48h with automatic refund; Express named for deadline buyers; revision turnaround with the same reviewer |
| Effort and sacrifice (higher = less) | 7 | 8 | One checkout for review plus revision; the money is no longer at risk if the review is thin |

Likelihood is the biggest gap and the biggest move, as the board predicted. Dream outcome stays modest on purpose: the honest outcome is better feedback, not a referral.

---

### The reviewer offer: "Review on your terms"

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

#### Value equation, reviewers (1 to 10)

| element | before | after | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome (useful side income, helping students) | 5 | 5 | unchanged; $14 is a small step, not a new outcome |
| Perceived likelihood (it works and does not cause trouble at work) | 2 | 5 | exact data statement; checklist and HR note; pay protection; queue shown before verifying |
| Time to result (first paid review) | 7 | 7 | unchanged |
| Effort and sacrifice (higher = less) | 6 | 7 | the employer check becomes a 10-minute task with a ready note instead of an open worry |

The reviewer offer can lower the fear but cannot remove it: some reviewers will check, and some employers will say no. That is a real supply limit the pilot must measure (board condition: "a written read on employer policies").

---

### Step 5: re-test

Not run here. Before either pitch goes live, three things it promises must exist: the one-page employer checklist and HR note (a document), the redo-or-refund claim path (by hand is fine for the pilot), and the price and pay changes in `pricing.ts`. The pitches leave out the sample review and the pool count because they are not built yet. The new pitches are in `applicants/pitch.md` and `reviewers/pitch.md` (old ones kept as `pitch-v1.md`). The controller runs the quick panel with the same seeds (11 applicants, 22 reviewers) and records the buy rate before (34% and 24%) and after, and which objections dropped. Note for that reading: the new applicant pitch says $19, so a flat buy rate at a 27% higher price is itself a gain in net per visitor. If nothing moves on the reviewer side, the problem is the market (employer risk), not the offer.

### Step 5: re-test result (same 20 personas per side, same seed, old pitch vs new)

| side | v1 pitch | v2 pitch (The Insider Read) | flips |
| --- | --- | --- | --- |
| Applicants | 3 / 20 buy at $15 | 3 / 20 buy at $19 | 2 no to yes (P010, P013), 2 yes to no (P011, P015) |
| Reviewers | 3 / 20 sign up at $12 | 2 / 20 sign up at $14 | 1 no to yes (P016), 2 yes to no (P017, P019) |

**Nothing moved.** On the applicant side the offer held the buy rate while the price rose 27% ($15 to $19), so revenue per 20 buyers rose from $45 to $57, but it did not convert a single extra buyer. The blockers are unchanged: "a review is not a referral" (need, 6), "ChatGPT and the career center are free" (price/trust/habit), and 48 hours being too slow. On the reviewer side, stating what is stored and offering an HR checklist did not reassure anyone: employer-permission worry rose from 11 to 15 of 18 passes. Per the skill: the problem is the market fit of each side, not the offer.

What this points to (for the CFO, marketing and launch to test with real people):
- Applicants: sell to the segments that buy (upperclassmen and recent grads, "pays for an edge", "deadline-driven"); stop marketing to free-only and AI-first students. Make speed the hook (Express) for deadline-driven buyers.
- Reviewers: the work-email requirement is the single biggest supply blocker. Recruit students just back from internships first (39% in the main panel vs 0 to 15% for alumni), and test a verification path that does not require a current work email (for example an offer letter or an intern badge checked by hand), clearly labelled as a product change to build and validate.

## The numbers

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

## Unit economics: Vouch (The Insider Read: $19 resume review by a verified insider; sources in cfo-sources.md)

Every number below comes from the input file. Nothing is looked up or guessed.

### One order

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

### The margin that matters

Fixed costs: $45 a month (Vercel Pro (published) $20, Supabase Pro (published; free tier possible at first) $25, Resend free tier (published) $0).

- **Break-even: 1 orders a day.** Below that you lose money every month.
- **Profit margin at your plan** (2 a day): **3%** of every sale, after every cost.
- Capacity: 3.0 a day.

### Year 1, month by month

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

### What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 3% | 1 | -$70 |
| Price -10% | -8% | never | -$658 |
| Volume -20% | 2% | 1 | -$164 |
| Unit costs +15% | -11% | never | -$881 |

### Red flags

- Year 1 loses money on operations (-$70).
- The startup spend is not earned back within year 1.

## Marketing

Date: 2026-10-13. Inputs: `panel/results.md` (the applicant panel, the paying side), `reviewers/panel/results.md`, `competitors.md`, `offer.md` (including the Step 5 re-test), `pricing.md`, `numbers.json` and `cfo.md`. Launch date chosen for this plan: **Tuesday, January 26, 2027** (15 weeks from today; the real-world test in `launch.md` runs first, in November 2026). Confirm the date against the pilot campus's spring-term calendar.

Panel quotes below are research from simulated buyers. They are never used in ads, posts or on the site as customer quotes.

### Step 1: what the evidence says

- **Who buys** (applicant panel, 50 simulated buyers, 34% buy at $15): recent grads still job hunting (50%), upperclassmen recruiting for full-time (45%); by behaviour, "pays for an edge" (75%) and "deadline-driven" (62%). Students earning $5,000 or more a year bought at 47%.
- **Who does not:** underclassmen (11%), free-only (0%), AI-first (0%), and anyone under $5,000 a year (0%). Do not spend effort on them.
- **Top objections:** trust in the reviewer (13 of 33 passes), "a review is not a referral" (19 of 50 mention referrals), free options and ChatGPT, "show me a sample first" (20 of 33 passes), 48h too slow (timing, 4).
- **The re-test** (`offer.md`, Step 5): the new offer ("The Insider Read", $19, redo guarantee, revision check) held the same buy rate at a 27% higher price but converted no one extra. Its conclusion: sell to the segments that already buy, stop marketing to free-only and AI-first students, and make speed (Express) the hook for deadline-driven buyers. This plan follows that.
- **Competitors** (`competitors.md`): Prepfully leads with "people who actually hire" from $79; Simplify with "fixed by a recruiter" at $129. Nobody found sells an async review by a verified insider at a named company for under about $30. Do not sound like a recruiter service; do not claim to be cheaper than "free".
- **What a customer is worth** (`cfo.md`): $1.52 per order after every direct cost, 1.1 orders per buyer in month one.

### Step 2: positioning

1. For upperclassmen and recent grads applying to a specific company, who are tired of guessing what that company wants, Vouch is the resume review by someone verified at that company, in 48 hours, unlike the career center or ChatGPT, which can't tell you how that company reads a resume.
2. For students with an application deadline this week, Vouch is the fastest way to get an insider's read on your resume (48 hours, or 24 with Express), unlike a two-week career-center wait.
3. For students who already pay for an edge (prep courses, coaching), Vouch is the insider review at $19, unlike $79 to $490 coaching services.

**Recommended: version 1.** It is the gap the competitor map supports (verified insider at a named company), it answers the top objection type in the panel (trust and "a stranger who may not even be at the company I want"), and it targets the two segments that buy most (recent grads 50%, upperclassmen 45%). Version 2 becomes the Express message inside the campaign, not the brand line. Version 3 leans on price comparison with services that include live calls, which invites the "but it's not the same" reply.

What we never say: that a review leads to a referral, an interview or a reply. The panel asked for exactly this; Vouch cannot promise it.

### Step 3: channels

| channel | why it fits this buyer | rough cost | how we know it worked |
| --- | --- | --- | --- |
| **Recruiting clubs at the pilot campus** (consulting, finance, CS, career-focused clubs): a 5-minute slot at a meeting, a post in their Slack, Discord or GroupMe, with officer permission | Upperclassmen recruiting for full-time are concentrated here; it puts a real person behind the product (trust objection) | $0 plus founder time | orders with that club's tracking link (`?c=club-name`) |
| **Founder-run short video and posts** (TikTok, Instagram, LinkedIn): one real sample review walked through on screen (with written consent, see `offer.md` Bonus 2), behind the scenes of verification | The applicant persona follows recruiting TikTok; a sample answers "show me before I pay" | $0 | link clicks per post; orders from the bio link |
| **Career-fair and deadline moments**: flyers or table tents near career events, posts timed to known application deadlines, Express message | Deadline-driven buyers are the second-best segment (62%) | about $50 printing (estimate) | QR-code visits; Express take-up |
| One small paid-social test, at the end of the campaign only | To learn the real click and conversion cost, not to scale | $150 (estimate) | cost per paid order versus the $1.67 cap below |

**Not doing, and why:** broad paid search and paid social (max CAC is about $1.67, see Step 5); underclassmen and first-internship channels (11% buy); Reddit self-promotion (subreddit rules restrict it and free-only users are 0% buyers); influencer partnerships (no budget; any paid one must be disclosed).

**Reviewer side** (supply first, per the board): returning interns are the best segment (39% in the reviewer panel). Recruit them in person through the same clubs and the founder's network, with the employer checklist from `ops.md` in hand. Employer permission is 33 of 38 reviewer passes, so every reviewer message leads with what Vouch stores and the checklist, never with "it's allowed".

### Step 4: the 30-day campaign (January 12 to February 11, 2027)

**Launch-week offer** (from `pricing.md`, date moved before publishing as `pricing.md` requires, because launch is after November 1): **Revision Check included in the $19 Insider Read through Sunday, February 28, 2027, or the first 150 orders, whichever comes first. Pilot orders from November count toward the 150.** After that it is +$5. Print the date; never extend it.

Before day -14: at least one active reviewer at every company listed on the site; sample review consented and ready; tracking links made per club.

| date | day | channel | what goes out |
| --- | ---: | --- | --- |
| Tue Jan 12 | -14 | Club officers (email/DM) | Ask 8 to 10 recruiting-club officers for a 5-minute slot or a post the week of Jan 25. Attach the one-paragraph description and the "feedback, not a referral" line. |
| Wed Jan 13 | -13 | Reviewers (DM) | Message returning interns already verified in the pilot: confirm availability for launch week; turn off Vacation Mode. |
| Thu Jan 14 | -12 | TikTok, Instagram | Teaser: "What does someone at [company] actually look at on your resume?" Founder on camera, no product yet. |
| Fri Jan 15 | -11 | LinkedIn | Founder post: why Vouch exists, what it is and is not (not a referral service). |
| Sat Jan 16 | -10 | TikTok, Instagram | Behind the scenes: how a reviewer gets verified (work email used once, hashed). |
| Sun Jan 17 | -9 | (none) | Rest day. Prepare the sample-review video. |
| Mon Jan 18 | -8 | Reviewers | Reviewer recruiting post in two clubs: "Back from an internship? Get paid $14 per review." Checklist link. |
| Tue Jan 19 | -7 | TikTok, Instagram | The sample review, walked through pin by pin (consented, redacted). |
| Wed Jan 20 | -6 | Club channels | "Next week: a resume read by someone at the company you're applying to." Waitlist link. |
| Thu Jan 21 | -5 | TikTok | Hook 4 (ChatGPT first, then us). |
| Fri Jan 22 | -4 | Flyers | Print and place near the career office and club spaces (with permission). QR to the site. |
| Sat Jan 23 | -3 | Instagram | Carousel: what you get for $19 (3+ pinned comments, spoken feedback as text, revision check until Feb 28). |
| Sun Jan 24 | -2 | (none) | Check every listed company has a free reviewer. Rehearse the club pitch. |
| Mon Jan 25 | -1 | Waitlist email | "Tomorrow." Price, what you get, the guarantee, the Feb 28 date. |
| **Tue Jan 26** | **0** | **All** | **Launch.** Waitlist email, club posts, video (hook 1), LinkedIn post. See `launch.md` run sheet. |
| Wed Jan 27 | 1 | Club meetings | 5-minute slots. Hook 2 on a slide. |
| Thu Jan 28 | 2 | TikTok | Hook 3 (the redo guarantee, explained). |
| Fri Jan 29 | 3 | Instagram | "Which companies have reviewers right now" story (only real, active ones). |
| Sat Jan 30 | 4 | (none) | Founder checks every order is on time. |
| Sun Jan 31 | 5 | TikTok | Behind the scenes: what a reviewer sees (alias only, redacted file). |
| Mon Feb 1 | 6 | Club channels | Hook 5 (Express for deadlines). |
| Tue Feb 2 | 7 | Email to buyers | Ask for the revised resume (Revision Check), and ask permission to use their experience; no quotes used without written consent. |
| Wed Feb 3 | 8 | TikTok, Instagram | Hook 6 (the redaction, shown). |
| Thu Feb 4 | 9 | LinkedIn | Founder: first week numbers in plain words (orders, on-time rate), no inflated claims. |
| Fri Feb 5 | 10 | Reviewers | Recruit for companies where buyers asked and no reviewer exists (from the waitlist "company" field). |
| Sat Feb 6 | 11 | Instagram | Hook 7. |
| Sun Feb 7 | 12 | (none) | Weekly numbers review (Step 5). |
| Mon Feb 8 | 13 | Paid social | Start the $150 test: hook 1 vs hook 5, upperclassmen at the pilot campus, 5 days. |
| Tue Feb 9 | 14 | TikTok | Hook 8. |
| Wed Feb 10 | 15 | Club channels | "Revision Check included until Feb 28." Real end date, hook 9. |
| Thu Feb 11 | 16 | Email | Waitlist non-buyers: the sample review again and the Feb 28 date. Hook 10. Then judge the paid test. |

**When there is nothing new to say:** how verification works, how redaction works, a reviewer explaining (anonymously, with consent) what they look for in general terms, the founder building a feature asked for by buyers, the honest weekly numbers.

#### Ten hooks

Each answers a panel objection or uses a buyer reason. Formats: V = first 3 seconds of a video, A = ad headline, S = flyer or sign.

1. (V) "Someone who works at the company you're applying to just read your resume." (answers: "a stranger who may not even be at the company I want")
2. (S) "Verified at the company. Read in 48 hours. $19." (trust; speed)
3. (V) "If the review is thin, a different reviewer redoes it. Free." (trust: "I can't tell if they're any good")
4. (A) "Run it through ChatGPT first. Then get the part it can't give you." (AI-first and free objection, without fighting free)
5. (S) "Deadline this week? 24-hour Express." (timing: "48 hours is too slow")
6. (V) "Your name never leaves your browser." Show the redaction. (privacy: "I don't want to upload my resume to a random site")
7. (A) "See exactly what you get: a real sample review." (the 20 of 33 who asked for a sample first)
8. (V) "This is not a referral. Here's what it is instead." (the referral objection, answered honestly)
9. (S) "Fix it, send it back, same reviewer checks again. Included until Feb 28." (buyer reason: "worth it compared to guessing")
10. (A) "Career center booked for two weeks? Insider read in 48 hours." (habit: career-center wait; only use if true at the pilot campus)

### Step 5: budget and numbers

**Budget** (the launch budget was not stated; this is the $250 estimate in `numbers.json`, an open question for the founder):

| line | amount (estimate) |
| --- | ---: |
| Printing (flyers, table tents) | $50 |
| Paid-social test, Feb 8 to 12 | $150 |
| Reviewer recruiting (coffee, snacks at sessions) | $50 |
| **Total** | **$250** |

**The most Vouch can pay to win a buyer:**

```
contribution per order (cfo.md)            $1.52
x orders per buyer in month one (panel)    x 1.1
= value of a buyer in month one             $1.67
```

So **max CAC is about $1.67** to break even on a buyer's first month. Repeat orders after month one are unknown; if a buyer made three orders in a year, the cap would be about $4.56 (3 x $1.52), but that is not evidence, only arithmetic. Any paid channel that costs more than about $1.67 per paying buyer loses money at today's margin. That is why the campaign is organic and the paid test is $150 to learn a number, not to grow.

**Three numbers to watch weekly:**

| number | target (estimate) | change something if |
| --- | --- | --- |
| Visitor-to-paid conversion on the checkout page | 8.5% (the plan's assumption) | under 4% for two weeks: go back to `/founder-offer` |
| Orders a day (7-day average) | 0.99 is break-even | under 0.5 by week 3 |
| Orders with no free reviewer at the chosen company (lost or refunded) | under 10% | above 20%: stop promoting, recruit reviewers first |

Also track: cost per paid order from the paid-social test (must be under $1.67 to keep spending), and quality-claim rate (planning rate 10%).

### Rules followed

No fake reviews, follower counts, testimonials or "as seen on". Panel quotes are research only. Any paid partnership is disclosed. No claim, anywhere, that a review leads to a referral, interview or reply. Not legal advice; check FTC endorsement rules before using any real customer's words.

## Brand

Date: 2026-10-13. Inputs: `idea.md`, `marketing.md` (positioning version 1: the resume review by someone verified at the company you're applying to, unlike the career center or ChatGPT), `competitors.md`, `panel/results.md`, `applicants/pitch.md`, and the product as built (`src/app/globals.css`).

**Working name: Vouch** (already in the product). The checks below found real reasons for caution but no confirmed hard conflict, so Vouch stays the working name until the user finishes the trademark check. Nothing here is registered, and I can only run public searches; a trademark lawyer confirms. Not legal advice.

### Step 2: name candidates

| # | name | style | what it says | out loud / on an icon | risk |
| --- | --- | --- | --- | --- | --- |
| 1 | **Vouch** | evocative | someone credible stands behind you | one syllable, easy; a "V" mark works at 32px | crowded name (see checks); "vouch" also suggests a referral, which the product does not sell |
| 2 | **Insider Read** | descriptive | exactly the product: a read by an insider | clear; long for an icon ("IR" is weak) | descriptive names are hard to protect as trademarks; already the offer name |
| 3 | **Second Read** | descriptive | another set of eyes | clear | generic; secondread.com is registered |
| 4 | **Countersign** | evocative | a second signature that confirms | three syllables; formal | countersign.com registered; sounds legal or financial |
| 5 | **Pinmark** | invented-ish | the pinned comments on your resume | crisp; good icon (a pin) | pinmark.com registered; says the feature, not the benefit |
| 6 | **Readback** | evocative | feedback that comes back to you | fine | readback.com registered; reads as a radio or aviation term |
| 7 | **Inside Look** | descriptive | a view from inside the company | clear | very common phrase; weak to protect |
| 8 | **Vouchr** / **Vouchly** | invented variant | Vouch with a twist | awkward to say and spell | looks like a workaround of a crowded name; same confusion risk |
| 9 | **Margin** | evocative | notes in the margin of your resume | short, nice icon | also means profit margin; common word, crowded |
| 10 | the founder's name or the pilot campus | founder / place | personal trust, local | depends | not proposed: founder's preference and campus not stated; a campus name would also need the school's permission to use its marks |

**Shortlist: Vouch, Insider Read, Pinmark.**

### The checks

#### What I could check (2026-10-13, public sources only)

- **Domains (whois):** vouch.com, vouch.io, getvouch.com, tryvouch.com, usevouch.com, vouchreview.com and vouchreviews.com are registered (by others, as far as whois shows). vouch.app has name servers set, so it is registered; I could not see by whom. **vouchresume.com returned "No match" (unregistered at the time of the check).** For Insider Read: insiderread.com is registered; **theinsiderread.com and getinsiderread.com returned "No match".** pinmark.com is registered. Availability changes daily; check again before buying.
- **Companies using the name:**
  - Vouch, a San Francisco business-insurance company for startups at vouch.com ([TechCrunch, 2019](https://techcrunch.com/2019/11/20/vouch-raises-45m-led-by-yc-continuity-for-business-insurance-that-targets-startups), [Coverager](https://coverager.com/vouch-insurance-raises-45-million/)). Different industry, but it owns the .com and the name's search results.
  - "Vouch", listed on PeerPush on February 14, 2026: "Turn trusted relationships into warm career introductions", for students, at getvouch.xyz ([PeerPush](https://peerpush.com/p/vouch)). **Same audience and an adjacent service (career introductions). This is the closest confusion risk found.** I found no trademark filing by it.
  - "JobVouch", an ATS resume tool ([Capterra listing](https://www.capterra.ie/software/1085910/JobVouch); page blocked my fetch, so details are from a search summary only).
- **Trademark (from search results that mirror USPTO data; I could not open the records, so owner and live/dead status are not confirmed):** several VOUCH marks exist, including Serial No. 86983396 (Reg. No. 5381355), described in the search summary as covering consumer-information rankings and reviews for educational service providers, and Serial No. 86443519 (Reg. No. 4974034), software-related. A VOUCH VAULT mark covers a recommendations app. **The first one could be close to Vouch's services; the user must check its status and goods/services on USPTO before investing in the name.**

#### Checks the user must run (not done by me)

| check | where | what to look for |
| --- | --- | --- |
| USPTO trademark search | [tmsearch.uspto.gov](https://tmsearch.uspto.gov/) | "VOUCH" and close spellings, live marks, in Class 35 (online marketplace / business services), Class 41 (education, career coaching, resume review), Class 42 (software as a service), Class 45 (online social networking). Open Serial Nos. 86983396 and 86443519 first. |
| EUIPO, UKIPO, CIPO | [euipo.europa.eu](https://euipo.europa.eu/eSearch/), [gov.uk/search-for-trademark](https://www.gov.uk/search-for-trademark), [CIPO database](https://ised-isde.canada.ca/cipo/trademark-search/srch) | only if launching outside the US; the plan is US-only |
| Domains | any registrar | vouchresume.com and theinsiderread.com (both unregistered when checked); a .app or .co for the short name |
| Handles | Instagram, TikTok, X, YouTube | @vouch is very likely taken (common word, existing companies); test @vouchresume, @vouch.reviews, @theinsiderread |
| Confusion with competitors | `competitors.md` | none of the mapped competitors (Prepfully, Simplify, WSO, Leland, Topmate, Resume Worded, TopResume) is named close to Vouch; the PeerPush "Vouch" and JobVouch are not in that map and should be added |
| A trademark lawyer | before spending on a logo or merchandise | clearance opinion |

**Recommendation:** keep **Vouch** as the product name and run the USPTO check this month. Use **"Vouch: The Insider Read"** on the site so search and memory attach to the descriptive half. If the USPTO check shows a live VOUCH mark covering reviews of education or career services, switch the public name to **Insider Read** (domain theinsiderread.com, if still free) before launch; the product code can keep "Vouch" internally.

One honest note on meaning: "vouch" implies someone will vouch for you, which is close to the referral that Vouch does not sell (19 of 50 panel buyers talked about referrals). The tagline and the copy must close that gap, which is why every tagline below says what the product does.

### Step 3: voice and promise

**The one-line promise:** "Someone verified at the company you're applying to reads your resume and tells you what they'd change, within 48 hours, or we redo it or refund you."

**Taglines (three options):**
1. "The insider read on your resume." (recommended: says the product, no referral implied)
2. "Read by someone who works there."
3. "Know what they'll think before you apply."

**Voice: three adjectives**

| adjective | do | don't |
| --- | --- | --- |
| Straight | say what you get and what you don't ("feedback, not a referral") | hint at outcomes ("land your dream job") |
| Specific | name the company, the 48 hours, the 3 pinned comments, the $19 | use vague claims ("expert", "top talent", "world-class") |
| Peer-level | sound like a student who has been through recruiting | sound like a recruiter agency or a bank |

**Before / after** (first line of `applicants/pitch.md`):

- Before: "Vouch, The Insider Read: a student or alum with a verified work email at the company you're applying to reviews your resume within 48 hours, for $19."
- After: "Applying to [company]? Someone who works there reads your resume in 48 hours. $19." (Fill in a company name only where an active reviewer is verified at that company.)

### Step 4: the look (brief)

Build on the product's existing tokens (`src/app/globals.css`) so the site and the brand match. Contrast computed with the WCAG formula:

| colour | hex | job | contrast |
| --- | --- | --- | --- |
| Ink | #1d1d1f | text, logo on light | 16.8:1 on white (AAA) |
| Vouch blue | #0066cc (text, links), #0071e3 (buttons with white text) | action, the brand accent | #0066cc on white 5.6:1 (AA); white on #0071e3 4.7:1 (AA for normal text) |
| Verified green | #1f7a35 | the "verified at company" badge only | 5.4:1 on white, both ways (AA) |
| Canvas | #f5f5f7 | backgrounds | ink on it 15.5:1 |

Keep green for one meaning only (verified). Do not borrow a competitor's colours; none of the mapped competitors' palettes were captured, so check their sites before final artwork.

**Type:** the app uses the device's system font (`system-ui`), which needs no licence on the web. For print, social graphics and the logo, use **Inter** (SIL Open Font License, free: [Google Fonts](https://fonts.google.com/specimen/Inter) or [rsms.me/inter](https://rsms.me/inter/)) for both display (semibold, tight tracking) and text. Do not use SF Pro in print or graphics: its licence from Apple is limited to designing for Apple platforms (read the licence before any use).

**Logo brief:**
- Must say: verified, a real person, a resume. Must not say: a handshake or a referral, a dollar sign, a graduation cap.
- Must work at: 32px app icon and favicon, a profile picture circle, a flyer header, black-and-white print.
- Direction: the wordmark "Vouch" in Inter semibold, ink on canvas, with a small mark (a pin or a check sitting on a document corner) in Vouch blue. The verified green stays out of the logo so the badge keeps its meaning.
- Avoid: a V that resembles the vouch.com insurance logo (check it before finalising).
- Concepts can be generated with an image tool if the user has one; generated images are concepts, not a finished logo, and a final logo should be drawn as a vector.

**The first five touchpoints:**
1. **Homepage:** tagline 1, the company picker showing only companies with an active reviewer, "$19, 48 hours", the redo guarantee in one line, "feedback, not a referral" above the fold, the sample review one click away.
2. **Checkout:** price, what you get, the claim rule ("fewer than 3 specific comments, or nothing about your target company: tell us within 3 days"), the launch bonus end date (February 28, 2027 or 150 orders).
3. **Confirmation email:** who will read it (alias, company, role), the 48-hour deadline as a date and time, what happens if it is late (automatic refund), how to send the revision.
4. **First social post:** the sample review walk-through (consented), not a logo reveal.
5. **Reply to the first complaint:** "Thanks for telling us. A different reviewer at [company] will redo it within 48 hours, or we'll refund you in full if none is free. You don't need to do anything else." Sent within 12 hours, signed by the founder by name.

### Rules followed

No competitor names, logos, colours or taglines copied. Inter is free to use under its licence; system fonts need none. Trademark notes are public searches, not legal advice.

## Operations

Date: 2026-10-13. Place: US, online, one pilot campus then two. Inputs: `idea.md`, `offer.md`, `numbers.json`, `cfo.md`, `board.md`, and the codebase (`src/`). Volume to run for: plan 1.56 orders a day, slow months 0.3 to 0.5 a day (estimates, `cfo-sources.md`). Rules differ by state and change; nothing here is legal or tax advice.

### Step 1: the daily cycle (two sides)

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

### Step 2: suppliers (all online services; prices checked 2026-10-13)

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

### Step 3: people

One person: the founder (unpaid student). Reviewers are independent users of the platform paid per review through Stripe, not staff. Whether that status holds, and how reviewer income is reported for tax, is a question for an accountant or lawyer.

| | term time (plan volume, ~1.5 orders a day) | slow month (~0.3 a day, summer) |
| --- | --- | --- |
| Order checks | 2 x 15 min daily | 1 x 15 min daily |
| Claims and support | about 1 h a week (estimate: 10% claims x ~11 orders a week) | under 30 min a week |
| Reviewer recruiting and verification | 2 to 3 h a week | 1 h a week (line up returning interns for fall) |
| Weekly close (Step 4, SOP 5) | 45 min | 30 min |
| **Total** | **about 7 to 8 h a week** (estimate) | **about 3 h a week** |

Cover for exams and travel: one trusted co-founder or friend with read access to the Supabase dashboard is not planned; until then, any absence over 24 hours means turning off new orders (see risk 4).

### Step 4: routines (SOPs)

#### SOP 1: recruiting and verifying a reviewer

1. Find candidates: students back from internships first (39% sign-up in the reviewer panel), then early-career alumni (15%). Sources: recruiting clubs, the founder's classmates, club alumni lists. Target: 150 contacts over two campuses by fall of year 1 (estimate, `cfo-sources.md`).
2. Message (or say in person): what the work is, pay ($14 standard, $20 picked, plus add-ons), what Vouch stores (hash of work email and domain only), and the **employer-policy checklist** below. Never say "it's allowed" or "anonymous".
3. They verify with a work email from a domain on the curated list. If the domain is not on the list, add it only if the company is in the launch list and the domain is the company's own (check the company's official site).
4. They set up Stripe Express. Earnings are held until payouts are enabled (built).
5. Founder check (10 min): the company matches the list; role tags filled; first review is watched end to end by the founder (read it before the applicant sees it is not built; read it right after delivery instead and coach if needed).
6. Add the company to the live company list only when it has at least one reviewer with payouts enabled and Vacation Mode off.
7. Record in a sheet: alias, company, campus, date verified, first-review date, reviews this month, claims.

#### SOP 2: daily order watch (morning and evening)

1. Open the Supabase dashboard (or the admin query saved there): orders open, hours left on each.
2. Any order with under 12 hours left and not started: message the reviewer through the app. Under 4 hours: expect the automatic reassignment; check another reviewer at that company is free.
3. Any company with no free reviewer: remove it from the live company list until one is free.
4. Read every review delivered since the last check (minutes each). If it fails the standard (fewer than 3 specific comments, nothing about the company or role), start SOP 3 before the applicant asks.
5. Inbox and claim form: answer within 12 hours.

#### SOP 3: the manual redo / refund (the quality guarantee)

Promise (from `offer.md`): within 3 days of delivery, if the review has fewer than 3 comments specific to the resume, or nothing tied to the target company or role, or the applicant says in one line what was missing, a different verified reviewer redoes it free within 48 hours (same company when available); if no one can, a full refund. One claim per order. The original reviewer keeps their pay.

1. **Log** the claim (date, order ID, the applicant's one line) in the claims sheet. Reply within 12 hours with the brief-approved reply in `brand.md` (touchpoint 5). Do not ask the applicant to prove anything; the rule is generous on purpose.
2. **Check eligibility:** within 3 days of delivery; first claim on this order. If not eligible, explain kindly and offer the Revision Check instead.
3. **Find a second reviewer** at the same company, then the same industry, with an open slot. Message them with the order and the 48-hour deadline.
4. **Reassign** the order to them. There is no admin button yet: do it in the Supabase dashboard (a saved, tested SQL snippet that copies the order to the new reviewer and resets the deadline). Test the snippet on a test order before the pilot.
5. **Pay the second reviewer $14** through a Stripe transfer to their connected account (no new charge to the applicant).
6. If no second reviewer accepts within 24 hours: **refund $19 in full** in the Stripe dashboard. Tell the applicant the same day. Stripe keeps its fee; Vouch absorbs the cost (about $15 to $19 per claim; the reserve is $1.50 per order).
7. **Never contact the reviewer's employer.** Tell the first reviewer privately what was missing; pay is kept.
8. **Weekly:** claims rate. If above 15% in any 2 weeks, pause new reviewers' onboarding and fix the guidance before promoting further (`offer.md`).

#### SOP 4: handling a complaint (any kind)

1. Reply within 12 hours, founder by name. Acknowledge, say what happens next and by when.
2. Quality: SOP 3. Late: confirm the automatic refund landed (Stripe dashboard). Privacy (e.g. something not redacted): remove the file from storage the same day, tell the applicant what was done, and log it as an incident.
3. A reviewer reports pressure for a referral: remind the applicant in writing that referrals are never sold or owed; repeat offenders lose access.
4. Never offer anything the plan has not priced (no extra free reviews beyond the guarantee).

#### SOP 5: weekly close (Sunday)

1. Stripe: charges, refunds, transfers and payouts this week; Connect fees accrued; disputes (any dispute: respond in the dashboard).
2. Sheet: orders a day (7-day average) vs break-even 0.99; visitor-to-paid conversion; orders lost to "no reviewer"; claim rate; reviews per active reviewer (the $0.80 fee estimate assumes 2.5).
3. Reviewer supply: active reviewers by company; companies to add or remove.
4. Bookkeeping: record income and costs (Wave Starter or a spreadsheet).
5. Write three lines: what changed, what to change, who to recruit.

#### Measuring the board's open questions (from day one)

- **Real review time:** the app records start and submit; report the median weekly.
- **Speech-capture failure rate across browsers:** log each dictation start that ends with no speech segment, by browser. Fallback: the app already has typed segments, capped at 30% of the transcript (`src/lib/dictation/transcript.ts`). If a browser fails often, show a "use Chrome or Safari" note before the reviewer starts, after testing which browsers actually work.

### Employer-policy checklist (the reviewer's one-page document)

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

### Step 5: tools (smallest stack)

| job | tool | published price | why |
| --- | --- | --- | --- |
| Payments and payouts | Stripe + Stripe Connect (Express) | 2.9% + $0.30; $2/active account; 0.25% + $0.25/payout | built in |
| Hosting | Vercel Pro | $20/month | commercial use requires a paid plan |
| Database, auth, storage | Supabase Pro | $25/month (free tier possible at first) | built in |
| Email | Resend Free | $0 | built in |
| Bookkeeping | Wave Starter or a spreadsheet | $0 | enough at about 50 orders a month |
| Claims, reviewer log, weekly numbers | Google Forms + Sheets | $0 | until in-app ratings and a claim button exist |
| Admin actions (reassign, remove company) | Supabase dashboard with saved SQL | included | until an admin page is built (board condition: admin override) |

### Step 6: licences, permits and insurance (checklist to confirm)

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

### Step 7: risk register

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

### Output

This file. `numbers.json` unchanged (the CFO already used published Stripe Connect fees). Next: `launch.md`.

## Launch plan

Date: 2026-10-13. Owner of every task: the founder (solo), unless a line says otherwise. Public launch: **Tuesday, January 26, 2027** (`marketing.md`). Before that, a paid real-world test in November 2026, because the simulated panel is not proof and the plan's volume rests on an assumed 8.5% visitor-to-paid conversion (`cfo-sources.md`).

### Step 1: the real-world test (first)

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

### Step 2: the countdown (today to January 26, 2027)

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

### Step 3: launch day run sheet (Tuesday, January 26, 2027)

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

### Step 4: the first 30 days (January 26 to February 25, 2027)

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

### Output

This file. Next: `/founder-plan` compiles everything.

_The panel is simulated buyers and the numbers are projections from your inputs. Confirm demand with real customers and costs with real quotes before you spend. Not financial, legal or tax advice._
