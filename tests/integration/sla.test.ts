import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, makeResume, disableAllAutoAccept } from './helpers';
import { getReviewerQueue } from '@/server/matching';
import { claimTicket } from '@/server/matching';
import { runSlaSweep } from '@/server/sla-worker';
import { submitReview } from '@/server/reviews';
import { makeSpeechSegment } from '@/lib/dictation/transcript';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
import { POST as cronPost } from '@/app/api/cron/sla/route';
beforeEach(async () => {
  setPaymentsForTesting(createFakePayments());
  fakeCalls.length = 0;
  await disableAllAutoAccept();
});
afterAll(async () => {
  await disableAllAutoAccept();
});
const H = 3600_000;

describe('SLA sweep', () => {
  it('releases an expired claim once, then lets the next reviewer keep it until the hard deadline', async () => {
    const app = await createUser(); const r = await makeReviewer({ companyDomain: 'globex.test' }); const r2nd = await makeReviewer({ companyDomain: 'globex.test' });
    const paidAt = new Date(Date.now() - H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt });
    await claimTicket(r.id, t, paidAt);
    const r1 = await runSlaSweep(new Date(paidAt.getTime() + 13 * H));
    expect(r1.released).toContain(t);
    expect((await admin().from('tickets').select('status, reassign_count').eq('id', t).single()).data).toEqual({ status: 'queued', reassign_count: 1 });
    expect(await claimTicket(r.id, t, new Date(paidAt.getTime() + 14 * H))).toMatchObject({ ok: false }); // the timed-out reviewer cannot take it back
    expect((await claimTicket(r2nd.id, t, new Date(paidAt.getTime() + 14 * H))).ok).toBe(true);
    const r2 = await runSlaSweep(new Date(paidAt.getTime() + 30 * H));
    expect(r2.released).not.toContain(t);
    expect((await admin().from('tickets').select('status').eq('id', t).single()).data?.status).toBe('claimed');
  });
  it('fully refunds past the hard deadline exactly once, and blocks late submission', async () => {
    const app = await createUser(); const r = await makeReviewer({ companyDomain: 'globex.test' });
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt, express: true });
    await claimTicket(r.id, t, paidAt);
    const later = new Date(paidAt.getTime() + 49 * H);
    expect((await runSlaSweep(later)).refunded).toContain(t);
    await runSlaSweep(later);
    const refunds = fakeCalls.filter(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:full:${t}`);
    expect(refunds).toHaveLength(1); expect((refunds[0].args as { amountCents: number }).amountCents).toBe(2500);
    const segs = [makeSpeechSegment(Array(80).fill('w').join(' '), 0, 32000)];
    const pins = [1, 2, 3].map(i => ({ page: 1, x: 0.1 * i, y: 0.1 * i, note: 'n' }));
    expect(await submitReview(r.id, t, { pins, segments: segs, summary: '', highPotential: false }, later)).toMatchObject({ ok: false });
    expect(fakeCalls.filter(c => c.op === 'transfer')).toHaveLength(0);
  });
  it('refunds unclaimed queued tickets and cancels stale unpaid drafts', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    const resumeId = await makeResume(app.id);
    const d = (await admin().from('tickets').insert({ applicant_id: app.id, resume_id: resumeId, mode: 'general', status: 'pending_payment', created_at: new Date(Date.now() - 25 * H).toISOString() }).select('id').single()).data!.id;
    const rep = await runSlaSweep(new Date());
    expect(rep.refunded).toContain(t); expect(rep.cancelled).toContain(d);
  });
  it('pages through all tickets when there are more than one page', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const ids = [await makeQueuedTicket(app.id, { companyDomain: null, paidAt }), await makeQueuedTicket(app.id, { companyDomain: null, paidAt }), await makeQueuedTicket(app.id, { companyDomain: null, paidAt })];
    const rep = await runSlaSweep(new Date(), { pageSize: 1 });
    for (const id of ids) expect(rep.refunded).toContain(id);
  });
  it('refunds a V2 child $5 from the parent payment, keeps the parent token consumed, and is idempotent', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const parent = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    await admin().from('tickets').update({ v2_token_used: true, status: 'completed' }).eq('id', parent);
    const parentPi = (await admin().from('tickets').select('stripe_payment_intent_id').eq('id', parent).single()).data!.stripe_payment_intent_id!;
    const child = await makeQueuedTicket(app.id, { companyDomain: null, paidAt, parentTicketId: parent, priceCents: 0, payoutCents: 0 });
    const rep = await runSlaSweep(new Date());
    expect(rep.refunded).toContain(child);
    await runSlaSweep(new Date());
    const refunds = fakeCalls.filter(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:v2:${parent}`);
    expect(refunds).toHaveLength(1);
    expect(refunds[0].args).toMatchObject({ amountCents: 500, paymentIntentId: parentPi });
    expect(fakeCalls.filter(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:full:${child}`)).toHaveLength(0);
    const p = (await admin().from('tickets').select('v2_token_used, refunded_cents').eq('id', parent).single()).data!;
    expect(p).toEqual({ v2_token_used: true, refunded_cents: 500 });
    const c = (await admin().from('tickets').select('status, refunded_cents, refund_pending_cents, stripe_refund_ids').eq('id', child).single()).data!;
    expect(c).toMatchObject({ status: 'refunded', refunded_cents: 0, refund_pending_cents: 0 });
    expect(c.stripe_refund_ids).toHaveLength(1);
  });
  it('keeps the ticket refunded and reports an error when the refund call fails', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    setPaymentsForTesting({ ...createFakePayments(), refund: async () => { throw new Error('stripe down'); } });
    const rep = await runSlaSweep(new Date());
    expect(rep.refunded).toContain(t);
    expect(rep.errors.some(e => e.ticketId === t && e.message.includes('stripe down'))).toBe(true);
    expect((await admin().from('tickets').select('status').eq('id', t).single()).data?.status).toBe('refunded');
  });
  it('cron route rejects requests without the bearer secret', async () => {
    expect((await cronPost(new Request('http://localhost/api/cron/sla', { method: 'POST' }))).status).toBe(401);
    expect((await cronPost(new Request('http://localhost/api/cron/sla', { method: 'POST', headers: { authorization: 'Bearer nope' } }))).status).toBe(401);
  });
  it('does not skip a later ticket when an earlier one changes mid-sweep', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const first = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    const second = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    // Pages are ordered by created_at,id; the earlier ticket is whichever sorts first.
    const rows = (await admin().from('tickets').select('id').in('id', [first, second]).order('created_at').order('id')).data!;
    const [early, late] = rows.map(r => r.id);
    let fired = false;
    const rep = await runSlaSweep(new Date(), {
      pageSize: 1,
      onPage: async () => {
        if (fired) return;
        fired = true;
        await admin().from('tickets').update({ status: 'completed' }).eq('id', early);
      },
    });
    expect(rep.refunded).toContain(late);
  });

  it('cancel_unpaid expires the checkout session first and leaves an already-paid session for the webhook', async () => {
    const app = await createUser();
    const resumeId = await makeResume(app.id);
    const mk = async (sessionId: string) => (await admin().from('tickets').insert({ applicant_id: app.id, resume_id: resumeId, mode: 'general', status: 'pending_payment', stripe_checkout_session_id: sessionId, created_at: new Date(Date.now() - 25 * H).toISOString() }).select('id').single()).data!.id;
    const open = await mk(`cs_open_${Date.now()}`); const paid = await mk(`cs_paid_${Date.now()}`);
    const expired: string[] = [];
    setPaymentsForTesting({ ...createFakePayments(), expireCheckout: async (id: string) => { expired.push(id); return { expired: !id.startsWith('cs_paid_') }; } });
    const rep = await runSlaSweep(new Date());
    expect(rep.cancelled).toContain(open);
    expect(rep.cancelled).not.toContain(paid);
    expect(expired.some(id => id.startsWith('cs_paid_'))).toBe(true);
    expect((await admin().from('tickets').select('status').eq('id', paid).single()).data?.status).toBe('pending_payment');
    expect((await admin().from('tickets').select('status').eq('id', open).single()).data?.status).toBe('cancelled');
  });
  it('cancel_unpaid reports provider errors and does not cancel', async () => {
    const app = await createUser();
    const resumeId = await makeResume(app.id);
    const sid = `cs_err_${Date.now()}`;
    const t = (await admin().from('tickets').insert({ applicant_id: app.id, resume_id: resumeId, mode: 'general', status: 'pending_payment', stripe_checkout_session_id: sid, created_at: new Date(Date.now() - 25 * H).toISOString() }).select('id').single()).data!.id;
    setPaymentsForTesting({ ...createFakePayments(), expireCheckout: async () => { throw new Error('stripe unreachable'); } });
    const rep = await runSlaSweep(new Date());
    expect(rep.errors.some(e => e.ticketId === t && e.message.includes('stripe unreachable'))).toBe(true);
    expect((await admin().from('tickets').select('status').eq('id', t).single()).data?.status).toBe('pending_payment');
  });
  it('does not return a timed-out claim to the reviewer who timed out (auto-accept or queue), but another reviewer gets it', async () => {
    const app = await createUser();
    const slow = await makeReviewer({ companyDomain: 'globex.test', autoAccept: false });
    const other = await makeReviewer({ companyDomain: 'globex.test', autoAccept: false });
    const paidAt = new Date(Date.now() - H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt });
    await claimTicket(slow.id, t, paidAt);
    // The slow reviewer now has auto-accept on: release must not hand the ticket straight back.
    await admin().from('reviewer_profiles').update({ auto_accept: true }).eq('user_id', slow.id);
    const rep = await runSlaSweep(new Date(paidAt.getTime() + 13 * H));
    expect(rep.released).toContain(t);
    const row = (await admin().from('tickets').select('status, reviewer_id, released_reviewer_id').eq('id', t).single()).data!;
    expect(row).toEqual({ status: 'queued', reviewer_id: null, released_reviewer_id: slow.id });
    expect((await getReviewerQueue(slow.id)).map(q => q.ticketId)).not.toContain(t);
    expect(await claimTicket(slow.id, t)).toMatchObject({ ok: false });
    expect((await getReviewerQueue(other.id)).map(q => q.ticketId)).toContain(t);
    await admin().from('reviewer_profiles').update({ auto_accept: true }).eq('user_id', other.id);
    const { autoAssign } = await import('@/server/matching');
    expect(await autoAssign(t)).toBe(other.id);
  });
});

describe('SLA reconcile stage', () => {
  const M = 60_000;
  const pendingRefund = async (ticketId: string, key: string, cents: number) =>
    admin().from('tickets').update({ refund_pending_cents: cents, pending_refund_key: key }).eq('id', ticketId);

  it('persists a failed full refund and retries it with the same idempotency key until it succeeds', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const t = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    setPaymentsForTesting({ ...createFakePayments(), refund: async () => { throw new Error('stripe down'); } });
    await runSlaSweep(new Date());
    expect((await admin().from('tickets').select('status, refund_pending_cents, pending_refund_key').eq('id', t).single()).data)
      .toEqual({ status: 'refunded', refund_pending_cents: 1500, pending_refund_key: `refund:full:${t}` });
    // Still down: stays pending and is reported.
    const still = await runSlaSweep(new Date());
    expect(still.errors.some(e => e.ticketId === t)).toBe(true);
    expect((await admin().from('tickets').select('refund_pending_cents').eq('id', t).single()).data?.refund_pending_cents).toBe(1500);
    // Stripe recovers.
    setPaymentsForTesting(createFakePayments());
    fakeCalls.length = 0;
    const ok = await runSlaSweep(new Date());
    expect(ok.reconciled.refunds).toContain(t);
    const call = fakeCalls.find(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:full:${t}`)!;
    expect(call.args).toMatchObject({ amountCents: 1500 });
    const row = (await admin().from('tickets').select('refund_pending_cents, pending_refund_key, stripe_refund_ids').eq('id', t).single()).data!;
    expect(row.refund_pending_cents).toBe(0); expect(row.pending_refund_key).toBeNull(); expect(row.stripe_refund_ids).toHaveLength(1);
    fakeCalls.length = 0;
    await runSlaSweep(new Date());
    expect(fakeCalls.filter(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:full:${t}`)).toHaveLength(0);
  });
  it('retries a pending express refund and a pending V2 refund (parent payment intent) by key kind', async () => {
    const app = await createUser();
    const exp = await makeQueuedTicket(app.id, { companyDomain: null, express: true });
    await admin().from('tickets').update({ status: 'completed' }).eq('id', exp);
    await pendingRefund(exp, `refund:express:${exp}`, 1000);
    const parent = await makeQueuedTicket(app.id, { companyDomain: null });
    await admin().from('tickets').update({ status: 'completed', v2_token_used: true }).eq('id', parent);
    const parentPi = (await admin().from('tickets').select('stripe_payment_intent_id').eq('id', parent).single()).data!.stripe_payment_intent_id!;
    const child = await makeQueuedTicket(app.id, { companyDomain: null, parentTicketId: parent, priceCents: 0, payoutCents: 0 });
    await admin().from('tickets').update({ status: 'refunded' }).eq('id', child);
    await pendingRefund(child, `refund:v2:${parent}`, 500);
    const rep = await runSlaSweep(new Date());
    expect(rep.reconciled.refunds).toEqual(expect.arrayContaining([exp, child]));
    const calls = fakeCalls.filter(c => c.op === 'refund').map(c => c.args as { idempotencyKey: string; amountCents: number; paymentIntentId: string });
    expect(calls.find(c => c.idempotencyKey === `refund:express:${exp}`)?.amountCents).toBe(1000);
    expect(calls.find(c => c.idempotencyKey === `refund:v2:${parent}`)).toMatchObject({ amountCents: 500, paymentIntentId: parentPi });
  });
  it('finalizes a ticket stuck in submitted for more than 5 minutes and pays the reviewer', async () => {
    const app = await createUser();
    const r = await makeReviewer({ companyDomain: 'globex.test', payoutsEnabled: true, stripeAccountId: 'acct_rec1' });
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
    await admin().from('tickets').update({ status: 'submitted', reviewer_id: r.id, submitted_at: new Date(Date.now() - 10 * M).toISOString() }).eq('id', t);
    await admin().from('reviews').insert({ ticket_id: t, summary: 's' });
    const fresh = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
    await admin().from('tickets').update({ status: 'submitted', reviewer_id: r.id, submitted_at: new Date().toISOString() }).eq('id', fresh);
    await admin().from('reviews').insert({ ticket_id: fresh, summary: 's' });
    const noReview = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
    await admin().from('tickets').update({ status: 'submitted', reviewer_id: r.id, submitted_at: new Date(Date.now() - 10 * M).toISOString() }).eq('id', noReview);
    const rep = await runSlaSweep(new Date());
    expect(rep.reconciled.finalized).toContain(t);
    expect(rep.reconciled.finalized).not.toContain(fresh);
    expect(rep.reconciled.finalized).not.toContain(noReview);
    expect((await admin().from('tickets').select('status, payout_status').eq('id', t).single()).data).toEqual({ status: 'completed', payout_status: 'transferred' });
    expect((await admin().from('tickets').select('status').eq('id', fresh).single()).data?.status).toBe('submitted');
    expect((await admin().from('tickets').select('status').eq('id', noReview).single()).data?.status).toBe('submitted');
    expect(fakeCalls.filter(c => c.op === 'transfer' && (c.args as { ticketId: string }).ticketId === t)).toHaveLength(1);
    // Leave no stuck 'submitted' rows for other files.
    await admin().from('tickets').update({ status: 'completed' }).in('id', [fresh, noReview]);
  });
  it('retries a payout whose transfer was claimed more than 5 minutes ago but never stored a transfer id', async () => {
    const app = await createUser();
    const r = await makeReviewer({ companyDomain: 'globex.test', payoutsEnabled: true, stripeAccountId: 'acct_rec2' });
    const mk = async (claimedAgoMin: number) => {
      const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
      await admin().from('tickets').update({ status: 'completed', reviewer_id: r.id, submitted_at: new Date().toISOString(), payout_status: 'transferred', payout_claimed_at: new Date(Date.now() - claimedAgoMin * M).toISOString() }).eq('id', t);
      return t;
    };
    const lost = await mk(10); const inFlight = await mk(1);
    const rep = await runSlaSweep(new Date());
    expect(rep.reconciled.payouts).toContain(lost);
    expect(rep.reconciled.payouts).not.toContain(inFlight);
    const row = (await admin().from('tickets').select('payout_status, stripe_transfer_id').eq('id', lost).single()).data!;
    expect(row.payout_status).toBe('transferred'); expect(row.stripe_transfer_id).toMatch(/^fake_tr_/);
    expect((await admin().from('tickets').select('stripe_transfer_id').eq('id', inFlight).single()).data?.stripe_transfer_id).toBeNull();
    await admin().from('tickets').update({ stripe_transfer_id: 'fake_tr_done' }).eq('id', inFlight);
  });
});
