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
