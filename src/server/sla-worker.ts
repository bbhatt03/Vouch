import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { now as clockNow } from '@/lib/clock';
import { nextSlaAction } from '@/lib/sla';
import { env } from '@/lib/env';
import { V2_TOKEN_REFUND_CENTS } from '@/lib/pricing';
import { autoAssign } from '@/server/matching';
import { broadcastQueueChanged } from '@/server/realtime';
import { getPayments } from '@/server/payments';
import { getUserEmail } from '@/server/tickets';
import { sendMail } from '@/server/mailer';
import { issueRefund, recordRefundDone } from '@/server/refunds';
import { payoutForTicket } from '@/server/payouts';

export type SweepReport = {
  released: string[];
  refunded: string[];
  cancelled: string[];
  /** Reconcile stage: tickets whose pending refund succeeded, stuck submissions finalized, payouts retried. */
  reconciled: { refunds: string[]; finalized: string[]; payouts: string[] };
  errors: { ticketId: string; message: string }[];
};

type Row = {
  id: string;
  status: 'draft' | 'pending_payment' | 'queued' | 'claimed';
  created_at: string;
  hard_deadline: string | null;
  claim_expires_at: string | null;
  reassign_count: number;
  reviewer_id: string | null;
  applicant_id: string;
  parent_ticket_id: string | null;
  price_cents: number;
  refunded_cents: number;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
};

const COLUMNS =
  'id,status,created_at,hard_deadline,claim_expires_at,reassign_count,reviewer_id,applicant_id,parent_ticket_id,price_cents,refunded_cents,stripe_payment_intent_id,stripe_checkout_session_id';

export const SLA_PAGE_SIZE = 500;

export async function runSlaSweep(
  now: Date = clockNow(),
  // onPage is a test seam called after each page is processed (before the next fetch).
  opts: { pageSize?: number; onPage?: () => Promise<void> } = {},
): Promise<SweepReport> {
  const db = adminSupabase();
  const pageSize = opts.pageSize ?? SLA_PAGE_SIZE;
  const report: SweepReport = { released: [], refunded: [], cancelled: [], reconciled: { refunds: [], finalized: [], payouts: [] }, errors: [] };
  // Keyset pagination: each row is visited at most once, whatever happens to rows mid-sweep.
  let cursor: { createdAt: string; id: string } | null = null;
  for (;;) {
    let q = db
      .from('tickets')
      .select(COLUMNS)
      .in('status', ['draft', 'pending_payment', 'queued', 'claimed'])
      .order('created_at')
      .order('id')
      .limit(pageSize);
    if (cursor) {
      const ts = `"${cursor.createdAt}"`;
      q = q.or(`created_at.gt.${ts},and(created_at.eq.${ts},id.gt.${cursor.id})`);
    }
    const { data, error } = await q;
    if (error) throw new Error(`sla sweep load failed: ${error.message}`);
    const rows = (data ?? []) as Row[];
    for (const t of rows) {
      try {
        const action = nextSlaAction(
          {
            status: t.status,
            createdAt: new Date(t.created_at),
            hardDeadline: t.hard_deadline ? new Date(t.hard_deadline) : null,
            claimExpiresAt: t.claim_expires_at ? new Date(t.claim_expires_at) : null,
            reassignCount: t.reassign_count,
          },
          now,
        );
        if (action.type === 'release_claim') await releaseClaim(t, now, report);
        else if (action.type === 'refund_full') await refundFull(t, report);
        else if (action.type === 'cancel_unpaid') {
          // A customer may be mid-payment: expire the Stripe session first. If it was already paid, leave the
          // ticket for the webhook to queue instead of cancelling a paid order.
          if (t.stripe_checkout_session_id) {
            const exp = await getPayments().expireCheckout(t.stripe_checkout_session_id);
            if (!exp.expired) continue;
          }
          const { data: row, error: e } = await db
            .from('tickets')
            .update({ status: 'cancelled' })
            .eq('id', t.id)
            .in('status', ['draft', 'pending_payment'])
            .select('id')
            .maybeSingle();
          if (e) throw new Error(e.message);
          if (row) report.cancelled.push(t.id);
        }
      } catch (e) {
        report.errors.push({ ticketId: t.id, message: e instanceof Error ? e.message : String(e) });
      }
    }
    if (rows.length < pageSize) break;
    const last = rows[rows.length - 1];
    cursor = { createdAt: last.created_at, id: last.id };
    await opts.onPage?.();
  }
  await reconcile(now, report);
  return report;
}

async function releaseClaim(t: Row, now: Date, report: SweepReport): Promise<void> {
  if (!t.reviewer_id || !t.claim_expires_at) return;
  const db = adminSupabase();
  const { data: row, error } = await db
    .from('tickets')
    .update({
      status: 'queued',
      reviewer_id: null,
      claimed_at: null,
      claim_expires_at: null,
      reassign_count: t.reassign_count + 1,
      released_reviewer_id: t.reviewer_id,
    })
    .eq('id', t.id)
    .eq('status', 'claimed')
    .eq('reviewer_id', t.reviewer_id)
    .eq('claim_expires_at', t.claim_expires_at)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return;
  report.released.push(t.id);
  await autoAssign(t.id, now);
  await broadcastQueueChanged();
}

async function refundFull(t: Row, report: SweepReport): Promise<void> {
  const db = adminSupabase();
  const isV2Child = t.parent_ticket_id !== null && t.price_cents === 0;
  const refundable = t.price_cents - t.refunded_cents;
  // DB transition first: only the winner of this conditional update touches Stripe.
  const { data: row, error } = await db
    .from('tickets')
    .update({ status: 'refunded', refunded_cents: t.price_cents })
    .eq('id', t.id)
    .in('status', ['queued', 'claimed'])
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return;
  report.refunded.push(t.id);

  let refundFailed = false;
  const fail = (message: string) => {
    refundFailed = true;
    report.errors.push({ ticketId: t.id, message: `refund failed: ${message}` });
  };

  if (isV2Child && t.parent_ticket_id) {
    // The reviewer failed the free revision: give the applicant their $5 token price back from the
    // parent's payment. The parent's token stays consumed (it cannot be re-used).
    const parentId = t.parent_ticket_id;
    const { data: parent } = await db.from('tickets').select('stripe_payment_intent_id').eq('id', parentId).maybeSingle();
    let booked = false;
    for (let i = 0; i < 3 && !booked; i++) {
      const { data: cur } = await db.from('tickets').select('refunded_cents').eq('id', parentId).maybeSingle();
      if (!cur) break;
      const { data: upd } = await db
        .from('tickets')
        .update({ refunded_cents: cur.refunded_cents + V2_TOKEN_REFUND_CENTS })
        .eq('id', parentId)
        .eq('refunded_cents', cur.refunded_cents)
        .select('id');
      booked = !!upd?.length;
    }
    if (!booked) report.errors.push({ ticketId: t.id, message: `v2 refund bookkeeping failed on parent ${parentId}` });
    const r = await issueRefund(t.id, {
      paymentIntentId: parent?.stripe_payment_intent_id ?? null,
      amountCents: V2_TOKEN_REFUND_CENTS,
      idempotencyKey: `refund:v2:${parentId}`,
    });
    if (!r.ok) fail(r.message);
  } else if (refundable > 0 && t.stripe_payment_intent_id) {
    const r = await issueRefund(t.id, {
      paymentIntentId: t.stripe_payment_intent_id,
      amountCents: refundable,
      idempotencyKey: `refund:full:${t.id}`,
    });
    if (!r.ok) fail(r.message);
  }

  if (refundFailed) return;
  try {
    const email = await getUserEmail(t.applicant_id);
    if (email) {
      await sendMail({
        to: email,
        subject: 'Your CampusCue review was refunded',
        text: `We could not get your review done in time, so it has been refunded in full. Details: ${env.appUrl()}/applicant/reviews/${t.id}`,
      });
    }
  } catch (e) {
    console.error('refund email failed', e);
  }
}

const STUCK_MS = 5 * 60_000;
const RECONCILE_LIMIT = 200;

/**
 * Repairs what a crash or a Stripe outage left half-done. Every step is idempotent (conditional updates
 * and stable Stripe idempotency keys), so running it every sweep is safe.
 */
async function reconcile(now: Date, report: SweepReport): Promise<void> {
  const db = adminSupabase();
  const cutoff = new Date(now.getTime() - STUCK_MS).toISOString();
  const note = (ticketId: string, e: unknown) =>
    report.errors.push({ ticketId, message: `reconcile: ${e instanceof Error ? e.message : String(e)}` });

  // (a) Retry refunds that the DB records but Stripe never confirmed, with the original idempotency key.
  const { data: pending } = await db
    .from('tickets')
    .select('id,parent_ticket_id,stripe_payment_intent_id,refund_pending_cents,pending_refund_key')
    .gt('refund_pending_cents', 0)
    .not('pending_refund_key', 'is', null)
    .limit(RECONCILE_LIMIT);
  for (const t of pending ?? []) {
    try {
      const key = t.pending_refund_key as string;
      let paymentIntentId = t.stripe_payment_intent_id;
      if ((key.startsWith('refund:v2:') || !paymentIntentId) && t.parent_ticket_id) {
        const { data: parent } = await db.from('tickets').select('stripe_payment_intent_id').eq('id', t.parent_ticket_id).maybeSingle();
        paymentIntentId = parent?.stripe_payment_intent_id ?? null;
      }
      if (!paymentIntentId) throw new Error('no payment intent for pending refund');
      const { refundId } = await getPayments().refund({ paymentIntentId, amountCents: t.refund_pending_cents, idempotencyKey: key });
      await recordRefundDone(t.id, refundId);
      report.reconciled.refunds.push(t.id);
    } catch (e) {
      note(t.id, e);
    }
  }

  // (b) A review row exists but the ticket never reached 'completed': finish it and pay the reviewer.
  const { data: stuck } = await db
    .from('tickets')
    .select('id')
    .eq('status', 'submitted')
    .lt('submitted_at', cutoff)
    .limit(RECONCILE_LIMIT);
  for (const t of stuck ?? []) {
    try {
      const { data: review } = await db.from('reviews').select('ticket_id').eq('ticket_id', t.id).maybeSingle();
      if (!review) continue;
      const { data: done, error } = await db.from('tickets').update({ status: 'completed' }).eq('id', t.id).eq('status', 'submitted').select('id');
      if (error) throw new Error(error.message);
      if (!done?.length) continue;
      report.reconciled.finalized.push(t.id);
      const paid = await payoutForTicket(t.id);
      if (!paid.ok) note(t.id, paid.error.message);
    } catch (e) {
      note(t.id, e);
    }
  }

  // (c) Payout claimed ('transferred') but no transfer id was ever stored: the process died mid-transfer.
  // Resetting is safe because the Stripe transfer idempotency key (transfer:<ticket>) dedupes.
  const { data: lost } = await db
    .from('tickets')
    .select('id')
    .eq('status', 'completed')
    .eq('payout_status', 'transferred')
    .is('stripe_transfer_id', null)
    .lt('payout_claimed_at', cutoff)
    .limit(RECONCILE_LIMIT);
  for (const t of lost ?? []) {
    try {
      const { data: reset, error } = await db
        .from('tickets')
        .update({ payout_status: 'pending_payout' })
        .eq('id', t.id)
        .eq('payout_status', 'transferred')
        .is('stripe_transfer_id', null)
        .select('id');
      if (error) throw new Error(error.message);
      if (!reset?.length) continue;
      const paid = await payoutForTicket(t.id);
      if (!paid.ok) note(t.id, paid.error.message);
      else report.reconciled.payouts.push(t.id);
    } catch (e) {
      note(t.id, e);
    }
  }
}
