import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { createUser, makeResume, makeReviewer, tagBySlug, admin, disableAllAutoAccept } from './helpers';
import { createDraftTicket, startCheckout, handleCheckoutCompleted, retryCheckout, type NewTicketInput } from '@/server/tickets';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';

beforeEach(async () => {
  setPaymentsForTesting(createFakePayments());
  fakeCalls.length = 0;
  await disableAllAutoAccept();
});
afterAll(disableAllAutoAccept);

const base = { companyId: null, industryTagId: null, roleWeights: {}, directReviewerId: null, express: false, coverLetterText: null, v2Token: false };

// Typed helpers (lint forbids `any`): unwrap a Result or fail the test.
async function draft(userId: string, input: NewTicketInput): Promise<string> {
  const r = await createDraftTicket(userId, input);
  if (!r.ok) throw new Error(`draft failed: ${r.error.code}`);
  return r.data.ticketId;
}
async function checkout(userId: string, ticketId: string): Promise<string> {
  const r = await startCheckout(userId, ticketId);
  if (!r.ok) throw new Error(`checkout failed: ${r.error.code}`);
  return r.data.url;
}

describe('tickets', () => {
  it('creates a draft with the quoted amounts and normalized weights', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const be = await tagBySlug('backend-swe'); const pm = await tagBySlug('product-management');
    const r = await createDraftTicket(u.id, { ...base, resumeId, mode: 'specialized', roleWeights: { [be.id]: 3, [pm.id]: 1 }, express: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const t = await admin().from('tickets').select('*').eq('id', r.data.ticketId).single();
    expect(t.data).toMatchObject({ status: 'draft', price_cents: 2500, platform_fee_cents: 300, reviewer_payout_cents: 2200, role_weights: { [be.id]: 75, [pm.id]: 25 } });
  });
  it('rejects bad input', async () => {
    const u = await createUser(); const other = await createUser(); const resumeId = await makeResume(other.id);
    expect(await createDraftTicket(u.id, { ...base, resumeId, mode: 'general' })).toMatchObject({ ok: false, error: { code: 'resume_not_found' } });
    const mine = await makeResume(u.id);
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'specialized' })).toMatchObject({ ok: false, error: { code: 'invalid_roles' } });
    const tech = await tagBySlug('tech');
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'specialized', roleWeights: { [tech.id]: 100 } })).toMatchObject({ ok: false, error: { code: 'invalid_roles' } });
    expect(await createDraftTicket(u.id, { ...base, resumeId: mine, mode: 'general', directReviewerId: u.id })).toMatchObject({ ok: false, error: { code: 'invalid_reviewer' } });
  });
  it('checkout → payment completes → queued with deadlines; duplicate completion is a no-op', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const ticketId = await draft(u.id, { ...base, resumeId, mode: 'general', express: true });
    expect(await checkout(u.id, ticketId)).toContain('/dev/fake-checkout');
    const row = await admin().from('tickets').select('stripe_checkout_session_id,status').eq('id', ticketId).single();
    expect(row.data?.status).toBe('pending_payment');
    const now = new Date('2026-03-01T12:00:00Z');
    const first = await handleCheckoutCompleted({ sessionId: row.data!.stripe_checkout_session_id!, paymentIntentId: 'fake_pi_1' }, now);
    expect(first).toMatchObject({ ok: true, data: { alreadyProcessed: false } });
    const t = await admin().from('tickets').select('*').eq('id', ticketId).single();
    expect(t.data?.status).toBe('queued');
    expect(new Date(t.data!.hard_deadline!).toISOString()).toBe('2026-03-03T12:00:00.000Z');
    expect(new Date(t.data!.express_deadline!).toISOString()).toBe('2026-03-02T12:00:00.000Z');
    const second = await handleCheckoutCompleted({ sessionId: row.data!.stripe_checkout_session_id!, paymentIntentId: 'fake_pi_1' }, now);
    expect(second).toMatchObject({ ok: true, data: { alreadyProcessed: true } });
  });
  it('auto-accept claims on payment', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const rev = await makeReviewer({ companyDomain: 'globex.test', autoAccept: true });
    const globex = (await admin().from('companies').select('id').eq('domain', 'globex.test').single()).data!.id;
    const ticketId = await draft(u.id, { ...base, resumeId, mode: 'general', companyId: globex });
    await checkout(u.id, ticketId);
    const sid = (await admin().from('tickets').select('stripe_checkout_session_id').eq('id', ticketId).single()).data!.stripe_checkout_session_id!;
    await handleCheckoutCompleted({ sessionId: sid, paymentIntentId: 'fake_pi_2' });
    const t = await admin().from('tickets').select('status, reviewer_id').eq('id', ticketId).single();
    expect(t.data).toEqual({ status: 'claimed', reviewer_id: rev.id });
  });
  it('retryCheckout expires the old session and returns a new checkout url', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const ticketId = await draft(u.id, { ...base, resumeId, mode: 'general' });
    await checkout(u.id, ticketId);
    const old = (await admin().from('tickets').select('stripe_checkout_session_id').eq('id', ticketId).single()).data!.stripe_checkout_session_id!;
    const r = await retryCheckout(u.id, ticketId);
    expect(r.ok).toBe(true);
    expect(fakeCalls).toContainEqual({ op: 'expireCheckout', args: { sessionId: old } });
    const row = (await admin().from('tickets').select('status,stripe_checkout_session_id').eq('id', ticketId).single()).data!;
    expect(row.status).toBe('pending_payment');
    expect(row.stripe_checkout_session_id).not.toBe(old);
    if (r.ok) expect(r.data.url).toContain('/dev/fake-checkout');
  });
  it('paying the old session after a retry still queues the ticket (metadata fallback)', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const ticketId = await draft(u.id, { ...base, resumeId, mode: 'general' });
    await checkout(u.id, ticketId);
    const old = (await admin().from('tickets').select('stripe_checkout_session_id').eq('id', ticketId).single()).data!.stripe_checkout_session_id!;
    expect((await retryCheckout(u.id, ticketId)).ok).toBe(true);
    const r = await handleCheckoutCompleted({ sessionId: old, paymentIntentId: 'fake_pi_old', ticketId });
    expect(r).toMatchObject({ ok: true, data: { alreadyProcessed: false } });
    expect((await admin().from('tickets').select('status').eq('id', ticketId).single()).data?.status).toBe('queued');
  });
  it("retryCheckout on another user's ticket is bad_state", async () => {
    const u = await createUser(); const other = await createUser(); const resumeId = await makeResume(u.id);
    const ticketId = await draft(u.id, { ...base, resumeId, mode: 'general' });
    await checkout(u.id, ticketId);
    expect(await retryCheckout(other.id, ticketId)).toMatchObject({ ok: false, error: { code: 'bad_state' } });
  });
});

describe('checkout expiry and cover letter masking', () => {
  it('creates the checkout session with an expiry that cannot outlive the ticket cancellation', async () => {
    const u = await createUser(); const resumeId = await makeResume(u.id);
    const id = await draft(u.id, { ...base, resumeId, mode: 'general' });
    const before = Date.now();
    await checkout(u.id, id);
    const call = fakeCalls.find((c) => c.op === 'createCheckout')!;
    const exp = (call.args as { expiresAt: Date }).expiresAt;
    expect(exp.getTime()).toBeGreaterThanOrEqual(before + 30 * 60_000);
    expect(exp.getTime()).toBeLessThanOrEqual(before + 23 * 3600_000 + 5000);
  });
  it('stores the cover letter with email, phone, links and the applicant name masked', async () => {
    const u = await createUser({ fullName: 'Jordan Rivera' }); const resumeId = await makeResume(u.id);
    const id = await draft(u.id, {
      ...base, resumeId, mode: 'general',
      coverLetterText: 'Hi, Jordan Rivera here. Email jordan.r@gmail.com, call (415) 555-0134, see linkedin.com/in/jordanr. I love data.',
    });
    const t = (await admin().from('tickets').select('cover_letter_text, price_cents').eq('id', id).single()).data!;
    expect(t.cover_letter_text).not.toMatch(/@|555|linkedin|jordan|rivera/i);
    expect(t.cover_letter_text).toContain('I love data.');
    expect(t.price_cents).toBe(2500);
  });
});
