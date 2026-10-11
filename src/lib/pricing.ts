export type LineItemKey = 'standard' | 'direct' | 'express' | 'cover_letter' | 'v2_token';
export type LineItem = { key: LineItemKey; label: string; priceCents: number; platformCents: number; reviewerCents: number };
export type QuoteOptions = { direct: boolean; express: boolean; coverLetter: boolean; v2Token: boolean };
export type Quote = {
  lineItems: LineItem[];
  priceCents: number;
  platformFeeCents: number;
  reviewerPayoutCents: number;
  deferredPayoutCents: number;
};

export const V2_CHILD_PAYOUT_CENTS = 400;
export const EXPRESS_REFUND_CENTS = 1000;
/** Refunded to the applicant when a V2 revision is not completed in time (the token's price). */
export const V2_TOKEN_REFUND_CENTS = 500;

const ITEMS: Record<LineItemKey, LineItem> = {
  standard: { key: 'standard', label: 'Standard Review', priceCents: 1500, platformCents: 300, reviewerCents: 1200 },
  direct: { key: 'direct', label: 'Direct Alum Selection', priceCents: 2500, platformCents: 500, reviewerCents: 2000 },
  express: { key: 'express', label: 'Priority Express (24h)', priceCents: 1000, platformCents: 0, reviewerCents: 1000 },
  cover_letter: { key: 'cover_letter', label: 'Cover Letter / Cold DM Audit', priceCents: 1000, platformCents: 200, reviewerCents: 800 },
  v2_token: { key: 'v2_token', label: 'V2 Re-Review Token', priceCents: 500, platformCents: 100, reviewerCents: 400 },
};

export function quote(opts: QuoteOptions): Quote {
  const keys: LineItemKey[] = [opts.direct ? 'direct' : 'standard'];
  if (opts.express) keys.push('express');
  if (opts.coverLetter) keys.push('cover_letter');
  if (opts.v2Token) keys.push('v2_token');
  const lineItems = keys.map((k) => ({ ...ITEMS[k] }));
  const sum = (f: (l: LineItem) => number) => lineItems.reduce((a, l) => a + f(l), 0);
  // The V2 token's reviewer share is held back and paid when the re-review happens.
  const deferredPayoutCents = lineItems.filter((l) => l.key === 'v2_token').reduce((a, l) => a + l.reviewerCents, 0);
  return {
    lineItems,
    priceCents: sum((l) => l.priceCents),
    platformFeeCents: sum((l) => l.platformCents),
    reviewerPayoutCents: sum((l) => l.reviewerCents) - deferredPayoutCents,
    deferredPayoutCents,
  };
}

export function formatCents(c: number): string {
  return `$${(c / 100).toFixed(2)}`;
}
