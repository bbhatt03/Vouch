import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createUser, makeResume, admin, disableAllAutoAccept } from './helpers';
import { createDraftTicket, startCheckout } from '@/server/tickets';
import { processStripeEvent } from '@/server/stripe-events';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments } from '@/server/payments/fake';

beforeEach(async () => {
  setPaymentsForTesting(createFakePayments());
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
const completed = (id: string, sessionId: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'checkout.session.completed',
  data: { object: { id: sessionId, payment_status: 'paid', payment_intent: 'pi_test_1', ...extra } },
});
const recorded = async (id: string) => (await admin().from('stripe_events').select('id').eq('id', id)).data!.length;

describe('processStripeEvent', () => {
  it('queues the ticket, records the event, and reports a replay as duplicate', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    const evt = completed(`evt_${randomUUID()}`, sessionId);
    expect(await processStripeEvent(evt)).toMatchObject({ status: 200, body: { ok: true } });
    expect((await admin().from('tickets').select('status').eq('id', ticketId).single()).data?.status).toBe('queued');
    expect(await recorded(evt.id)).toBe(1);
    expect(await processStripeEvent(evt)).toEqual({ status: 200, body: { ok: true, duplicate: true } });
  });
  it('returns 500 and does not record the event when the handler fails', async () => {
    const evt = completed(`evt_${randomUUID()}`, 'cs_unknown');
    expect((await processStripeEvent(evt)).status).toBe(500);
    expect(await recorded(evt.id)).toBe(0);
  });
  it('ignores an unpaid session and leaves the ticket pending_payment', async () => {
    const { ticketId, sessionId } = await pendingTicket();
    const evt = completed(`evt_${randomUUID()}`, sessionId, { payment_status: 'unpaid' });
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
