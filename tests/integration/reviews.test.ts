import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, disableAllAutoAccept } from './helpers';
import { claimTicket } from '@/server/matching';
import { submitReview } from '@/server/reviews';
import { makeSpeechSegment, makeTypedSegment } from '@/lib/dictation/transcript';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments, fakeCalls } from '@/server/payments/fake';
beforeEach(async () => { await disableAllAutoAccept(); setPaymentsForTesting(createFakePayments()); fakeCalls.length = 0; });
afterAll(async () => { await disableAllAutoAccept(); });

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const goodSegments = () => [makeSpeechSegment(words(40), 0, 16000), makeSpeechSegment(words(40), 16000, 32000)];
const pins = [{ page: 1, x: 0.2, y: 0.2, note: 'Quantify this' }, { page: 1, x: 0.4, y: 0.5, note: 'Lead with impact' }, { page: 1, x: 0.6, y: 0.8, note: 'Cut this line' }];

async function claimed(opts: { express?: boolean; paidAt?: Date } = {}) {
  const app = await createUser(); const r = await makeReviewer({ payoutsEnabled: true, stripeAccountId: 'fake_acct_r' });
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test', express: opts.express, paidAt: opts.paidAt });
  expect((await claimTicket(r.id, t, opts.paidAt)).ok).toBe(true);
  return { app, r, t };
}

describe('submitReview', () => {
  it('stores pins + transcript, completes the ticket, and pays the reviewer', async () => {
    const { r, t } = await claimed();
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: 'Solid', highPotential: false });
    expect(res).toEqual({ ok: true, data: { connectionId: null } });
    const row = await admin().from('tickets').select('status, payout_status').eq('id', t).single();
    expect(row.data).toEqual({ status: 'completed', payout_status: 'transferred' });
    expect((await admin().from('review_pins').select('id').eq('ticket_id', t)).data).toHaveLength(3);
    const tr = await admin().from('review_transcripts').select('speech_word_count, typed_word_count').eq('ticket_id', t).single();
    expect(tr.data).toEqual({ speech_word_count: 80, typed_word_count: 0 });
    expect((fakeCalls.find(c => c.op === 'transfer')!.args as { amountCents: number }).amountCents).toBe(1200);
  });
  it('rejects fewer than 3 pins, typed-only transcripts, and other reviewers', async () => {
    const { r, t } = await claimed();
    expect(await submitReview(r.id, t, { pins: pins.slice(0, 2), segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'invalid_pins' } });
    expect(await submitReview(r.id, t, { pins, segments: [makeTypedSegment(words(120), 0)], summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'invalid_transcript' } });
    const other = await makeReviewer({});
    expect(await submitReview(other.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'not_assigned' } });
  });
  it('rejects dictation longer than the review session', async () => {
    const { r, t } = await claimed();
    const segs = [makeSpeechSegment(words(40), 0, 100_000), makeSpeechSegment(words(40), 100_000, 200_000)];
    expect(await submitReview(r.id, t, { pins, segments: segs, summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'invalid_transcript', message: "Dictation timing doesn't match your review session." } });
  });
  it('refunds the express fee when late and reduces payout', async () => {
    const paidAt = new Date(Date.now() - 30 * 3600_000);
    const { r, t } = await claimed({ express: true, paidAt });
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(res.ok).toBe(true);
    expect((fakeCalls.find(c => c.op === 'refund')!.args as { amountCents: number }).amountCents).toBe(1000);
    const row = await admin().from('tickets').select('refunded_cents, reviewer_payout_cents, refund_pending_cents, stripe_refund_ids').eq('id', t).single();
    expect(row.data).toMatchObject({ refunded_cents: 1000, reviewer_payout_cents: 1200, refund_pending_cents: 0 });
    expect(row.data?.stripe_refund_ids).toHaveLength(1);
  });
  it('keeps the DB refund record and completes when the Stripe refund throws', async () => {
    const real = createFakePayments();
    setPaymentsForTesting({ ...real, refund: async () => { throw new Error('stripe down'); } });
    const paidAt = new Date(Date.now() - 30 * 3600_000);
    const { r, t } = await claimed({ express: true, paidAt });
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(res.ok).toBe(true);
    const row = await admin().from('tickets').select('status, refunded_cents, reviewer_payout_cents, payout_status, refund_pending_cents, pending_refund_key').eq('id', t).single();
    expect(row.data).toEqual({ status: 'completed', refunded_cents: 1000, reviewer_payout_cents: 1200, payout_status: 'transferred', refund_pending_cents: 1000, pending_refund_key: `refund:express:${t}` });
    expect((fakeCalls.find(c => c.op === 'transfer')!.args as { amountCents: number }).amountCents).toBe(1200);
  });
  it('rolls back cleanly to claimed when an insert fails', async () => {
    const { r, t } = await claimed();
    // Seam: a pre-existing reviews row makes the final insert violate its primary key.
    await admin().from('reviews').insert({ ticket_id: t, summary: 'stale' });
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(res).toMatchObject({ ok: false, error: { code: 'internal' } });
    expect((await admin().from('tickets').select('status, submitted_at').eq('id', t).single()).data).toEqual({ status: 'claimed', submitted_at: null });
    expect((await admin().from('review_pins').select('id').eq('ticket_id', t)).data).toHaveLength(0);
    expect((await admin().from('review_transcripts').select('ticket_id').eq('ticket_id', t)).data).toHaveLength(0);
  });
  it('creates a pending connection for high-potential candidates', async () => {
    const { app, r, t } = await claimed();
    const res = await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: true });
    const c = await admin().from('connections').select('*').eq('id', (res as { data: { connectionId: string } }).data.connectionId).single();
    expect(c.data).toMatchObject({ applicant_id: app.id, reviewer_id: r.id, status: 'pending' });
  });
  it('rejects double submission', async () => {
    const { r, t } = await claimed();
    await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false });
    expect(await submitReview(r.id, t, { pins, segments: goodSegments(), summary: '', highPotential: false })).toMatchObject({ ok: false, error: { code: 'already_submitted' } });
  });
});
