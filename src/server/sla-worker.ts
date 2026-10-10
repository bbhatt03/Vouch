import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { now as clockNow } from '@/lib/clock';
import { nextSlaAction } from '@/lib/sla';
import { env } from '@/lib/env';
import { autoAssign } from '@/server/matching';
import { broadcastQueueChanged } from '@/server/realtime';
import { getPayments } from '@/server/payments';
import { getUserEmail } from '@/server/tickets';
import { sendMail } from '@/server/mailer';

export type SweepReport = { released: string[]; refunded: string[]; cancelled: string[]; errors: { ticketId: string; message: string }[] };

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
};

const COLUMNS =
  'id,status,created_at,hard_deadline,claim_expires_at,reassign_count,reviewer_id,applicant_id,parent_ticket_id,price_cents,refunded_cents,stripe_payment_intent_id';

export async function runSlaSweep(now: Date = clockNow()): Promise<SweepReport> {
  const db = adminSupabase();
  const report: SweepReport = { released: [], refunded: [], cancelled: [], errors: [] };
  const { data, error } = await db.from('tickets').select(COLUMNS).in('status', ['draft', 'pending_payment', 'queued', 'claimed']);
  if (error) throw new Error(`sla sweep load failed: ${error.message}`);

  for (const t of (data ?? []) as Row[]) {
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
  return report;
}

async function releaseClaim(t: Row, now: Date, report: SweepReport): Promise<void> {
  if (!t.reviewer_id) return;
  const db = adminSupabase();
  const { data: row, error } = await db
    .from('tickets')
    .update({ status: 'queued', reviewer_id: null, claimed_at: null, claim_expires_at: null, reassign_count: t.reassign_count + 1 })
    .eq('id', t.id)
    .eq('status', 'claimed')
    .eq('reviewer_id', t.reviewer_id)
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

  if (t.parent_ticket_id && t.price_cents === 0) {
    const { error: pe } = await db.from('tickets').update({ v2_token_used: false }).eq('id', t.parent_ticket_id);
    if (pe) report.errors.push({ ticketId: t.id, message: `v2 token reset failed: ${pe.message}` });
  }

  if (refundable > 0 && t.stripe_payment_intent_id) {
    try {
      await getPayments().refund({
        paymentIntentId: t.stripe_payment_intent_id,
        amountCents: refundable,
        idempotencyKey: `refund:full:${t.id}`,
      });
    } catch (e) {
      console.error(`MANUAL ACTION: full refund failed for ticket ${t.id}`, e);
      report.errors.push({ ticketId: t.id, message: `refund failed: ${e instanceof Error ? e.message : String(e)}` });
    }
  }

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
