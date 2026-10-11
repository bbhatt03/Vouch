import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { getPayments } from '@/server/payments';

/**
 * Issues a Stripe refund for an amount the DB already records as refunded. On success the Stripe
 * refund id is appended to the ticket; on failure the amount and idempotency key are persisted
 * (refund_pending_cents / pending_refund_key) so the reconcile stage can retry the same call.
 * Never rolls anything back.
 */
export async function issueRefund(
  ticketId: string,
  args: { paymentIntentId: string | null; amountCents: number; idempotencyKey: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = adminSupabase();
  try {
    if (!args.paymentIntentId) throw new Error('no payment intent found');
    const { refundId } = await getPayments().refund({
      paymentIntentId: args.paymentIntentId,
      amountCents: args.amountCents,
      idempotencyKey: args.idempotencyKey,
    });
    await recordRefundDone(ticketId, refundId);
    return { ok: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`MANUAL ACTION: refund failed for ticket ${ticketId} (key ${args.idempotencyKey}); reconcile will retry`, e);
    const { error } = await db
      .from('tickets')
      .update({ refund_pending_cents: args.amountCents, pending_refund_key: args.idempotencyKey })
      .eq('id', ticketId);
    if (error) console.error('MANUAL ACTION: could not persist pending refund', ticketId, error.message);
    return { ok: false, message };
  }
}

/** Clears any pending refund on the ticket and records the Stripe refund id. */
export async function recordRefundDone(ticketId: string, refundId: string): Promise<void> {
  const db = adminSupabase();
  const { data } = await db.from('tickets').select('stripe_refund_ids').eq('id', ticketId).maybeSingle();
  const ids = data?.stripe_refund_ids ?? [];
  const { error } = await db
    .from('tickets')
    .update({
      refund_pending_cents: 0,
      pending_refund_key: null,
      stripe_refund_ids: ids.includes(refundId) ? ids : [...ids, refundId],
    })
    .eq('id', ticketId);
  if (error) console.error('could not record refund id', ticketId, refundId, error.message);
}
