/* eslint-disable @typescript-eslint/no-explicit-any -- test inspects loosely-typed results and fake call args */
import { randomUUID } from 'node:crypto';
import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket } from './helpers';
import { payoutForTicket, releasePendingPayouts, startOnboarding, monthEarningsCents, handleAccountUpdated } from '@/server/payouts';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(() => { setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });

async function completedTicket(reviewerId: string) {
  const app = await createUser();
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
  await admin().from('tickets').update({ status: 'completed', reviewer_id: reviewerId, submitted_at: new Date().toISOString() }).eq('id', t);
  return t;
}
describe('payouts', () => {
  it('holds payouts until onboarding, then releases them once', async () => {
    const r = await makeReviewer({});
    const t = await completedTicket(r.id);
    expect(await payoutForTicket(t)).toEqual({ ok: true, data: { status: 'pending_payout' } });
    const ob: any = await startOnboarding(r.id);
    expect(ob.data.url).toContain('/dev/fake-onboarding');
    await admin().from('reviewer_profiles').update({ payouts_enabled: true }).eq('user_id', r.id);
    expect(await releasePendingPayouts(r.id)).toBe(1);
    expect(await releasePendingPayouts(r.id)).toBe(0);
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(1);
    expect((fakeCalls.find(c => c.op === 'transfer')!.args as any).amountCents).toBe(1200);
    const row = await admin().from('tickets').select('payout_status, stripe_transfer_id').eq('id', t).single();
    expect(row.data?.payout_status).toBe('transferred'); expect(row.data?.stripe_transfer_id).toMatch(/^fake_tr_/);
  });
  it('transfers immediately when payouts are enabled and is idempotent', async () => {
    const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_x' });
    const t = await completedTicket(r.id);
    await payoutForTicket(t); await payoutForTicket(t);
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(1);
  });
  it('sums this month earnings', async () => {
    const r = await makeReviewer({});
    await completedTicket(r.id); await completedTicket(r.id);
    expect(await monthEarningsCents(r.id)).toBe(2400);
  });
  it('does not double-transfer under concurrency', async () => {
    const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_c' });
    const t = await completedTicket(r.id);
    const [a, b] = await Promise.all([payoutForTicket(t), payoutForTicket(t)]);
    expect(a.ok && b.ok).toBe(true);
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(1);
  });
  it('reverts to pending_payout when the transfer fails', async () => {
    const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_f' });
    const t = await completedTicket(r.id);
    const fake = createFakePayments();
    setPaymentsForTesting({ ...fake, transfer: async () => { throw new Error('boom'); } });
    const res = await payoutForTicket(t);
    expect(res.ok).toBe(false);
    const row = await admin().from('tickets').select('payout_status').eq('id', t).single();
    expect(row.data?.payout_status).toBe('pending_payout');
  });
  it('account.updated enables payouts and releases pending', async () => {
    const acct = `fake_acct_${randomUUID()}`;
    const r = await makeReviewer({ stripeAccountId: acct });
    const t = await completedTicket(r.id);
    await payoutForTicket(t);
    await handleAccountUpdated(acct, true);
    const row = await admin().from('tickets').select('payout_status').eq('id', t).single();
    expect(row.data?.payout_status).toBe('transferred');
  });
});
