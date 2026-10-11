import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createUser, makeResume, admin, disableAllAutoAccept } from './helpers';
import { createDraftTicket, startCheckout, retryCheckout } from '@/server/tickets';
import { processStripeEvent } from '@/server/stripe-events';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';

beforeEach(async () => {
  setPaymentsForTesting(createFakePayments());
  fakeCalls.length = 0;
  await disableAllAutoAccept();
});
afterAll(disableAllAutoAccept);

const base = { companyId: null, industryTagId: null, roleWeights: {}, directReviewerId: null, express: false, coverLetterText: null, v2Token: false };

async function pendingTicket(): Promise<{ userId: string; ticketId: string; sessionId: string }> {
  const u = await createUser();
  const resumeId = await makeResume(u.id);
  const d = await createDraftTicket(u.id, { ...base, resumeId, mode: 'general' });
  if (!d.ok) throw new Error(d.error.code);
  const c = await startCheckout(u.id, d.data.ticketId);
  if (!c.ok) throw new Error(c.error.code);
  const row = await admin().from('tickets').select('stripe_checkout_session_id').eq('id', d.data.ticketId).single();
  return { userId: u.id, ticketId: d.data.ticketId, sessionId: row.data!.stripe_checkout_session_id! };
}
const completed = (id: string, sessionId: string, ticketId: string | null, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'checkout.session.completed',
  data: { object: { id: sessionId, payment_status: 'paid', payment_intent: 'pi_test_1', amount_total: 1500, ...(ticketId ? { metadata: { ticket_id: ticketId } } : {}), ...extra } },
});
const orphanRefunds = (pi: string) =>
  fakeCalls.filter((c) => c.op === 'refund' && (c.args as { idempotencyKey: string }).idempotencyKey === `refund:orphan:${pi}`);
const recorded = async (id: string) => (await admin().from('stripe_events').select('id').eq('id', id)).data!.length;

describe('processStripeEvent', () => {
  it('queues the ticket, records the event, and reports a replay as duplicate', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    const evt = completed(`evt_${randomUUID()}`, sessionId, ticketId);
    expect(await processStripeEvent(evt)).toMatchObject({ status: 200, body: { ok: true } });
    expect((await admin().from('tickets').select('status').eq('id', ticketId).single()).data?.status).toBe('queued');
    expect(await recorded(evt.id)).toBe(1);
    expect(await processStripeEvent(evt)).toEqual({ status: 200, body: { ok: true, duplicate: true } });
  });
  it('returns 500 and does not record the event when the handler fails', async () => {
    // Unknown ticket + metadata => orphan refund; if that refund fails Stripe must retry.
    setPaymentsForTesting({ ...createFakePayments(), refund: async () => { throw new Error('stripe down'); } });
    const evt = completed(`evt_${randomUUID()}`, 'cs_unknown', randomUUID(), { payment_intent: 'pi_fail_1' });
    expect((await processStripeEvent(evt)).status).toBe(500);
    expect(await recorded(evt.id)).toBe(0);
  });
  it('ignores a foreign session (no ticket metadata) with 200', async () => {
    const evt = completed(`evt_${randomUUID()}`, 'cs_foreign', null, { payment_intent: 'pi_foreign_1' });
    expect(await processStripeEvent(evt)).toEqual({ status: 200, body: { ok: true, ignored: 'foreign' } });
    expect(fakeCalls.filter((c) => c.op === 'refund')).toHaveLength(0);
  });
  it('refunds an orphan payment for a ticket that does not exist instead of looping on 500', async () => {
    const pi = `pi_ghost_${randomUUID()}`;
    const evt = completed(`evt_${randomUUID()}`, 'cs_ghost', randomUUID(), { payment_intent: pi, amount_total: 2500 });
    expect(await processStripeEvent(evt)).toMatchObject({ status: 200, body: { ok: true } });
    const refunds = orphanRefunds(pi);
    expect(refunds).toHaveLength(1);
    expect(refunds[0].args).toMatchObject({ paymentIntentId: pi, amountCents: 2500 });
    expect(await recorded(evt.id)).toBe(1);
  });
  it('refunds payment of a superseded session for a ticket that is already queued by another payment', async () => {
    const { userId, ticketId, sessionId: sessionA } = await pendingTicket();
    expect((await retryCheckout(userId, ticketId)).ok).toBe(true);
    const sessionB = (await admin().from('tickets').select('stripe_checkout_session_id').eq('id', ticketId).single()).data!.stripe_checkout_session_id!;
    expect(sessionB).not.toBe(sessionA);
    const piB = `pi_B_${randomUUID()}`; const piA = `pi_A_${randomUUID()}`;
    expect(await processStripeEvent(completed(`evt_${randomUUID()}`, sessionB, ticketId, { payment_intent: piB }))).toMatchObject({ status: 200 });
    expect((await admin().from('tickets').select('status, stripe_payment_intent_id').eq('id', ticketId).single()).data).toEqual({ status: 'queued', stripe_payment_intent_id: piB });
    // The old session is paid late: it must be refunded, and must not touch the queued ticket.
    expect(await processStripeEvent(completed(`evt_${randomUUID()}`, sessionA, ticketId, { payment_intent: piA }))).toMatchObject({ status: 200, body: { ok: true } });
    expect(orphanRefunds(piA)).toHaveLength(1);
    expect(orphanRefunds(piB)).toHaveLength(0);
    expect((await admin().from('tickets').select('status, stripe_payment_intent_id').eq('id', ticketId).single()).data).toEqual({ status: 'queued', stripe_payment_intent_id: piB });
  });
  it('does not refund a true duplicate of the payment that queued the ticket', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    await processStripeEvent(completed(`evt_${randomUUID()}`, sessionId, ticketId));
    expect(await processStripeEvent(completed(`evt_${randomUUID()}`, sessionId, ticketId))).toMatchObject({ status: 200 });
    expect(fakeCalls.filter((c) => c.op === 'refund')).toHaveLength(0);
  });
  it('refunds a paid session whose ticket was cancelled', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    await admin().from('tickets').update({ status: 'cancelled' }).eq('id', ticketId);
    const pi = `pi_cancelled_${randomUUID()}`;
    expect(await processStripeEvent(completed(`evt_${randomUUID()}`, sessionId, ticketId, { payment_intent: pi }))).toMatchObject({ status: 200 });
    expect(orphanRefunds(pi)).toHaveLength(1);
    expect((await admin().from('tickets').select('status').eq('id', ticketId).single()).data?.status).toBe('cancelled');
  });
  it('ignores an unpaid session and leaves the ticket pending_payment', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    const evt = completed(`evt_${randomUUID()}`, sessionId, ticketId, { payment_status: 'unpaid' });
    expect(await processStripeEvent(evt)).toMatchObject({ status: 200, body: { ignored: 'unpaid' } });
    expect((await admin().from('tickets').select('status').eq('id', ticketId).single()).data?.status).toBe('pending_payment');
  });
});

describe('startCheckout negatives', () => {
  it('rejects a non-draft ticket with bad_state and another user with not_found', async () => {
    const { userId, ticketId } = await pendingTicket();
    expect(await startCheckout(userId, ticketId)).toMatchObject({ ok: false, error: { code: 'bad_state' } });
    const other = await createUser();
    expect(await startCheckout(other.id, ticketId)).toMatchObject({ ok: false, error: { code: 'not_found' } });
  });
});
