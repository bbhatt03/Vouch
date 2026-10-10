import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, makeResume, disableAllAutoAccept } from './helpers';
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
  it('releases an expired claim once, then lets the reviewer keep it until the hard deadline', async () => {
    const app = await createUser(); const r = await makeReviewer({ companyDomain: 'globex.test' });
    const paidAt = new Date(Date.now() - H);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test', paidAt });
    await claimTicket(r.id, t, paidAt);
    const r1 = await runSlaSweep(new Date(paidAt.getTime() + 13 * H));
    expect(r1.released).toContain(t);
    expect((await admin().from('tickets').select('status, reassign_count').eq('id', t).single()).data).toEqual({ status: 'queued', reassign_count: 1 });
    await claimTicket(r.id, t, new Date(paidAt.getTime() + 14 * H));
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
  it('refunds a V2 child without a Stripe call and frees the parent token', async () => {
    const app = await createUser();
    const paidAt = new Date(Date.now() - 50 * H);
    const parent = await makeQueuedTicket(app.id, { companyDomain: null, paidAt });
    await admin().from('tickets').update({ v2_token_used: true, status: 'completed' }).eq('id', parent);
    const child = await makeQueuedTicket(app.id, { companyDomain: null, paidAt, parentTicketId: parent, priceCents: 0, payoutCents: 0 });
    const rep = await runSlaSweep(new Date());
    expect(rep.refunded).toContain(child);
    expect(fakeCalls.filter(c => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:full:${child}`)).toHaveLength(0);
    expect((await admin().from('tickets').select('v2_token_used').eq('id', parent).single()).data?.v2_token_used).toBe(false);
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
});
