import { env } from '@/lib/env';
import { adminSupabase } from '@/lib/supabase/admin';
import { paymentsMode } from '@/server/payments';
import { stripeClient } from '@/server/payments/stripe';
import { handleCheckoutCompleted } from '@/server/tickets';

export const runtime = 'nodejs';

export async function POST(req: Request): Promise<Response> {
  if (paymentsMode() !== 'stripe') return new Response('Not found', { status: 404 });
  const body = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';
  let event: ReturnType<ReturnType<typeof stripeClient>['webhooks']['constructEvent']>;
  try {
    event = stripeClient().webhooks.constructEvent(body, sig, env.stripeWebhookSecret());
  } catch {
    return Response.json({ ok: false, error: 'invalid_signature' }, { status: 400 });
  }

  const { error } = await adminSupabase().from('stripe_events').insert({ id: event.id, type: event.type });
  if (error) {
    if (error.code === '23505') return Response.json({ ok: true, duplicate: true });
    return Response.json({ ok: false, error: 'db_error' }, { status: 500 });
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object;
      const r = await handleCheckoutCompleted({ sessionId: s.id, paymentIntentId: String(s.payment_intent) });
      if (!r.ok) console.error('checkout.session.completed failed', r.error);
      break;
    }
    case 'account.updated':
      // Task 15 wires handleAccountUpdated here.
      break;
    default:
      break;
  }
  return Response.json({ ok: true });
}
