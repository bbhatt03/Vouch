import { describe, it, expect } from 'vitest';
import { deadlinesOnPayment, claimExpiry, nextSlaAction, isExpressLate, canSubmit, timeRemaining, HOUR_MS } from '@/lib/sla';
const t0 = new Date('2026-01-01T00:00:00Z'); const at = (h: number) => new Date(t0.getTime() + h * HOUR_MS);
describe('sla', () => {
  it('sets deadlines', () => {
    expect(deadlinesOnPayment(t0, false)).toEqual({ hardDeadline: at(48), expressDeadline: null });
    expect(deadlinesOnPayment(t0, true)).toEqual({ hardDeadline: at(48), expressDeadline: at(24) });
  });
  it('caps claim window at the hard deadline', () => {
    expect(claimExpiry(at(0), at(48))).toEqual(at(12));
    expect(claimExpiry(at(40), at(48))).toEqual(at(48));
  });
  const base = { status: 'claimed' as const, createdAt: t0, hardDeadline: at(48), claimExpiresAt: at(12), reassignCount: 0 };
  it('releases an expired claim once', () => {
    expect(nextSlaAction(base, at(13))).toEqual({ type: 'release_claim' });
    expect(nextSlaAction({ ...base, reassignCount: 1 }, at(13))).toEqual({ type: 'none' });
  });
  it('refunds past the hard deadline (queued or claimed) and prefers refund over release', () => {
    expect(nextSlaAction(base, at(49))).toEqual({ type: 'refund_full' });
    expect(nextSlaAction({ ...base, status: 'queued', claimExpiresAt: null }, at(49))).toEqual({ type: 'refund_full' });
  });
  it('ignores finished tickets', () => {
    for (const status of ['completed', 'refunded', 'cancelled', 'submitted'] as const) expect(nextSlaAction({ ...base, status }, at(100))).toEqual({ type: 'none' });
  });
  it('cancels stale unpaid drafts', () => {
    expect(nextSlaAction({ ...base, status: 'pending_payment', hardDeadline: null, claimExpiresAt: null }, at(25))).toEqual({ type: 'cancel_unpaid' });
    expect(nextSlaAction({ ...base, status: 'draft', hardDeadline: null, claimExpiresAt: null }, at(23))).toEqual({ type: 'none' });
  });
  it('express lateness and submit window', () => {
    expect(isExpressLate({ express: true, expressDeadline: at(24) }, at(25))).toBe(true);
    expect(isExpressLate({ express: true, expressDeadline: at(24) }, at(23))).toBe(false);
    expect(isExpressLate({ express: false, expressDeadline: null }, at(47))).toBe(false);
    expect(canSubmit({ status: 'claimed', hardDeadline: at(48) }, at(47))).toBe(true);
    expect(canSubmit({ status: 'claimed', hardDeadline: at(48) }, at(49))).toBe(false);
    expect(canSubmit({ status: 'queued', hardDeadline: at(48) }, at(1))).toBe(false);
  });
  it('formats remaining time', () => {
    expect(timeRemaining(at(11.7), t0)).toBe('11h 42m');
    expect(timeRemaining(at(0.5), t0)).toBe('30m');
    expect(timeRemaining(t0, at(1))).toBe('Overdue');
  });
});
