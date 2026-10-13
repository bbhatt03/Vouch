# Board brief: Vouch

This brief stands alone. Everything below is what the founder has stated or what exists in the product today.

# Vouch

- What it is: a two-sided, peer-to-peer resume review marketplace: students pay a flat fee to have their redacted resume reviewed by verified students and alumni who work (or intern) at the companies they are targeting, and those reviewers get paid per review.
- Who it is for: (1) Applicants: US college students and recent grads recruiting for internships and new-grad roles (tech, finance, consulting first) who are tired of cold LinkedIn DMs that go unanswered. (2) Reviewers: students with an internship and alumni with a verified work email at a target company who want flexible side income.
- What it sells, at what price: a 48-hour resume review for $15 flat (reviewer keeps $12, Vouch keeps $3). Add-ons: Direct Alum Selection $25 instead of $15 (reviewer $20), Priority Express 24h +$10 (all to reviewer), Cover letter / cold DM audit +$10 (reviewer $8), V2 re-review +$5 (reviewer $4). Reviewers earn $48 to $80 an hour at about 15 minutes per review.
- Where and how: online web app (built, running locally, not yet launched). Applicants find it through campus channels and word of mouth; delivery is asynchronous: the resume is auto-redacted in the browser, a verified reviewer drops pin comments and dictates spoken feedback, payment is held by Stripe and paid out to the reviewer on submission, automatic refund if the 48h deadline is missed. A reviewer can flag a high-potential candidate; if the applicant accepts, both identities unlock and a chat opens (a path to an organic referral; referrals are never sold).
- Budget and constraints: founder is a student building solo; the product is already built. Launch budget not stated. Infrastructure runs on free tiers at launch (Supabase, Resend, Vercel; Vercel Pro about $20/month for commercial use), plus Stripe fees (2.9% + $0.30 per charge). Reviewer supply is limited to work-email domains on a curated company list.

## More context from the founder

- The problem as the founder sees it: students network on LinkedIn just to get honest resume feedback; cold DMs to employees have very low reply rates even with LinkedIn Premium; paid resume services cost $100 to $300; feedback that does come is vague. Students also want a real conversation with someone inside a target company and a shot at a referral.
- Positioning on the landing page: "Get your resume reviewed. Or get paid to review." Peer-to-peer first: students helping students; one account with two modes (Applicant and Reviewer).
- Trust mechanics already built: reviewers verify a work email at a company on the list (only a hash of the email is stored); students can verify a .edu email for a "Verified Student" badge; reviewers are anonymous behind an alias until both sides opt in to connect.
- Authenticity mechanics already built: reviewers must dictate at least 75 spoken words (browser speech recognition), paste is blocked, typed edits are capped at 30%, and the server checks speaking pace and timing; plus at least 3 pin comments on the resume.
- Matching: General mode goes to any verified reviewer at the target company; Specialized mode routes by a weighted role mix to reviewers with matching role tags.
- Payments: Stripe Checkout, escrowed Stripe Connect payouts on submission, automatic refunds for missed deadlines, reassignment once if a reviewer stalls.
- Not built yet: same-school matching, reviewer ratings, admin console, inbound-email verification in production.
- Unknowns nobody has measured yet: how many students would pay, how many reviewers would sign up and stay active, customer acquisition cost, whether employers object to employees reviewing resumes for pay.
