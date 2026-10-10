import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { handleAccountUpdated } from '@/server/payouts';
import { handleCheckoutCompleted } from '@/server/tickets';

export type StripeEventLike = { id: string; type: string; data: { object: unknown } };
type Out = { status: number; body: unknown };

/**
 * Process first, record after: a failed or thrown handler returns 500 without recording the
 * event, so Stripe retries. Handlers are idempotent, so a replay after a late insert is safe.
 */
export async function processStripeEvent(event: StripeEventLike): Promise<Out> {
  const db = adminSupabase();
  const { data: seen } = await db.from('stripe_events').select('id').eq('id', event.id).maybeSingle();
  if (seen) return { status: 200, body: { ok: true, duplicate: true } };

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object as { id: string; payment_status?: string; payment_intent?: string | { id: string } | null; metadata?: Record<string, string> | null };
        const pi = typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent?.id ?? null);
        if (s.payment_status !== 'paid' || !pi) return { status: 200, body: { ok: true, ignored: 'unpaid' } };
        const r = await handleCheckoutCompleted({ sessionId: s.id, paymentIntentId: pi, ticketId: s.metadata?.ticket_id });
        if (!r.ok) {
          console.error('checkout.session.completed failed', r.error);
          return { status: 500, body: { ok: false, error: r.error.code } };
        }
        break;
      }
      case 'account.updated': {
        const a = event.data.object as { id: string; payouts_enabled?: boolean };
        await handleAccountUpdated(a.id, !!a.payouts_enabled);
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error(`stripe event ${event.type} threw`, e);
    return { status: 500, body: { ok: false, error: 'handler_error' } };
  }

  const { error } = await db.from('stripe_events').insert({ id: event.id, type: event.type });
  if (error && error.code !== '23505') console.error('stripe_events insert failed', error.message);
  return { status: 200, body: { ok: true } };
}
