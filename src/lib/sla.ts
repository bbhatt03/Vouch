export type TicketStatus = 'draft' | 'pending_payment' | 'queued' | 'claimed' | 'submitted' | 'completed' | 'refunded' | 'cancelled';

export const HOUR_MS = 3_600_000;
export const HARD_DEADLINE_MS = 48 * HOUR_MS;
export const EXPRESS_DEADLINE_MS = 24 * HOUR_MS;
export const CLAIM_WINDOW_MS = 12 * HOUR_MS;
export const PENDING_PAYMENT_TTL_MS = 24 * HOUR_MS;
export const MAX_REASSIGNS = 1;

export function deadlinesOnPayment(paidAt: Date, express: boolean): { hardDeadline: Date; expressDeadline: Date | null } {
  return {
    hardDeadline: new Date(paidAt.getTime() + HARD_DEADLINE_MS),
    expressDeadline: express ? new Date(paidAt.getTime() + EXPRESS_DEADLINE_MS) : null,
  };
}

export function claimExpiry(claimedAt: Date, hardDeadline: Date): Date {
  return new Date(Math.min(claimedAt.getTime() + CLAIM_WINDOW_MS, hardDeadline.getTime()));
}

export type SlaTicket = { status: TicketStatus; createdAt: Date; hardDeadline: Date | null; claimExpiresAt: Date | null; reassignCount: number };
export type SlaAction = { type: 'none' } | { type: 'release_claim' } | { type: 'refund_full' } | { type: 'cancel_unpaid' };

export function nextSlaAction(t: SlaTicket, now: Date): SlaAction {
  if ((t.status === 'draft' || t.status === 'pending_payment') && now.getTime() - t.createdAt.getTime() > PENDING_PAYMENT_TTL_MS) {
    return { type: 'cancel_unpaid' };
  }
  if ((t.status === 'queued' || t.status === 'claimed') && t.hardDeadline && now.getTime() > t.hardDeadline.getTime()) {
    return { type: 'refund_full' };
  }
  if (t.status === 'claimed' && t.claimExpiresAt && now.getTime() > t.claimExpiresAt.getTime() && t.reassignCount < MAX_REASSIGNS) {
    return { type: 'release_claim' };
  }
  return { type: 'none' };
}

export function isExpressLate(t: { express: boolean; expressDeadline: Date | null }, submittedAt: Date): boolean {
  return t.express && t.expressDeadline !== null && submittedAt.getTime() > t.expressDeadline.getTime();
}

export function canSubmit(t: { status: TicketStatus; hardDeadline: Date | null }, now: Date): boolean {
  return t.status === 'claimed' && (t.hardDeadline === null || now.getTime() <= t.hardDeadline.getTime());
}

export function timeRemaining(deadline: Date, now: Date): string {
  const ms = deadline.getTime() - now.getTime();
  if (ms <= 0) return 'Overdue';
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

const MIN = 60_000;
const HOUR = 3600_000;

/**
 * Stripe Checkout `expires_at`: the session must not outlive the ticket's 24h unpaid cancellation
 * (min(now + 23h, created + 23h)), but Stripe requires at least 30 minutes, so never earlier than now + 31 min.
 */
export function checkoutExpiresAt(now: Date, ticketCreatedAt: Date): Date {
  const capped = Math.min(now.getTime() + 23 * HOUR, ticketCreatedAt.getTime() + 23 * HOUR);
  return new Date(Math.max(capped, now.getTime() + 31 * MIN));
}
