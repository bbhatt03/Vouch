import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { err, ok, type Result } from '@/lib/result';
import { getPayments } from '@/server/payments';

export async function startOnboarding(reviewerId: string): Promise<Result<{ url: string }>> {
  const db = adminSupabase();
  const { data: rp } = await db.from('reviewer_profiles').select('stripe_account_id').eq('user_id', reviewerId).maybeSingle();
  if (!rp) return err('not_found', 'Reviewer profile not found.');
  try {
    const payments = getPayments();
    let accountId = rp.stripe_account_id;
    if (!accountId) {
      accountId = (await payments.createConnectAccount({ userId: reviewerId })).accountId;
      // Conditional store so concurrent starts converge on one account.
      const { data: stored } = await db
        .from('reviewer_profiles')
        .update({ stripe_account_id: accountId })
        .eq('user_id', reviewerId)
        .is('stripe_account_id', null)
        .select('stripe_account_id');
      if (!stored?.length) {
        const { data: again } = await db.from('reviewer_profiles').select('stripe_account_id').eq('user_id', reviewerId).single();
        accountId = again?.stripe_account_id ?? accountId;
      }
    }
    const { url } = await payments.onboardingLink({
      accountId,
      returnUrl: `${env.appUrl()}/reviewer/payouts?returned=1`,
      refreshUrl: `${env.appUrl()}/reviewer/payouts?refresh=1`,
    });
    return ok({ url });
  } catch (e) {
    console.error('startOnboarding failed', e);
    return err('payments_error', 'Could not start payout setup. Please try again.');
  }
}

export async function syncAccountStatus(reviewerId: string): Promise<{ payoutsEnabled: boolean }> {
  const db = adminSupabase();
  const { data: rp } = await db.from('reviewer_profiles').select('stripe_account_id,payouts_enabled').eq('user_id', reviewerId).maybeSingle();
  if (!rp?.stripe_account_id) return { payoutsEnabled: false };
  const { payoutsEnabled } = await getPayments().getAccountStatus(rp.stripe_account_id);
  if (payoutsEnabled !== rp.payouts_enabled) {
    await db.from('reviewer_profiles').update({ payouts_enabled: payoutsEnabled }).eq('user_id', reviewerId);
  }
  if (payoutsEnabled) await releasePendingPayouts(reviewerId);
  return { payoutsEnabled };
}

export async function handleAccountUpdated(accountId: string, payoutsEnabled: boolean): Promise<void> {
  const db = adminSupabase();
  const { data: rp } = await db.from('reviewer_profiles').select('user_id').eq('stripe_account_id', accountId).maybeSingle();
  if (!rp) return;
  const { error } = await db.from('reviewer_profiles').update({ payouts_enabled: payoutsEnabled }).eq('user_id', rp.user_id);
  if (error) throw new Error(`handleAccountUpdated: ${error.message}`);
  if (payoutsEnabled) await releasePendingPayouts(rp.user_id);
}

export async function payoutForTicket(ticketId: string): Promise<Result<{ status: 'transferred' | 'pending_payout' | 'none' }>> {
  const db = adminSupabase();
  const { data: t } = await db
    .from('tickets')
    .select('id,status,reviewer_id,reviewer_payout_cents,payout_status,stripe_payment_intent_id,parent_ticket_id')
    .eq('id', ticketId)
    .maybeSingle();
  if (!t) return err('not_found', 'Ticket not found.');
  if (t.payout_status === 'transferred') return ok({ status: 'transferred' });
  if (t.status !== 'completed' || !t.reviewer_id) return err('not_completed', 'Ticket is not completed.');

  if (t.reviewer_payout_cents <= 0) {
    await db.from('tickets').update({ payout_status: 'none' }).eq('id', ticketId).neq('payout_status', 'transferred');
    return ok({ status: 'none' });
  }

  const { data: rp } = await db.from('reviewer_profiles').select('payouts_enabled,stripe_account_id').eq('user_id', t.reviewer_id).maybeSingle();
  if (!rp || !rp.payouts_enabled || !rp.stripe_account_id) {
    await db.from('tickets').update({ payout_status: 'pending_payout' }).eq('id', ticketId).neq('payout_status', 'transferred');
    return ok({ status: 'pending_payout' });
  }

  let paymentIntentId = t.stripe_payment_intent_id;
  if (!paymentIntentId && t.parent_ticket_id) {
    const { data: parent } = await db.from('tickets').select('stripe_payment_intent_id').eq('id', t.parent_ticket_id).maybeSingle();
    paymentIntentId = parent?.stripe_payment_intent_id ?? null;
  }
  if (!paymentIntentId) return err('no_payment', 'No payment found for this ticket.');

  // Claim first: only one caller flips to 'transferred' and goes on to call transfer.
  const { data: claimed } = await db
    .from('tickets')
    .update({ payout_status: 'transferred', payout_claimed_at: new Date().toISOString() })
    .eq('id', ticketId)
    .neq('payout_status', 'transferred')
    .select('id');
  if (!claimed?.length) return ok({ status: 'transferred' });

  try {
    const { transferId } = await getPayments().transfer({
      amountCents: t.reviewer_payout_cents,
      destinationAccountId: rp.stripe_account_id,
      ticketId,
      paymentIntentId,
    });
    const { error } = await db.from('tickets').update({ stripe_transfer_id: transferId }).eq('id', ticketId);
    if (error) console.error('payout: could not store transfer id', ticketId, transferId, error.message);
    return ok({ status: 'transferred' });
  } catch (e) {
    console.error('payout transfer failed', ticketId, e);
    await db.from('tickets').update({ payout_status: 'pending_payout' }).eq('id', ticketId).is('stripe_transfer_id', null);
    return err('transfer_failed', 'Transfer failed; it will be retried.');
  }
}

export async function releasePendingPayouts(reviewerId: string): Promise<number> {
  const { data } = await adminSupabase()
    .from('tickets')
    .select('id')
    .eq('reviewer_id', reviewerId)
    .eq('status', 'completed')
    .eq('payout_status', 'pending_payout')
    .order('submitted_at');
  let n = 0;
  for (const t of data ?? []) {
    const r = await payoutForTicket(t.id);
    if (r.ok && r.data.status === 'transferred') n++;
  }
  return n;
}

export async function monthEarningsCents(reviewerId: string, now: Date = new Date()): Promise<number> {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
  const { data } = await adminSupabase()
    .from('tickets')
    .select('reviewer_payout_cents')
    .eq('reviewer_id', reviewerId)
    .eq('status', 'completed')
    .gte('submitted_at', monthStart)
    .lt('submitted_at', nextMonth);
  return (data ?? []).reduce((s, t) => s + t.reviewer_payout_cents, 0);
}
