import { env } from '@/lib/env';
import { paymentsMode } from '@/server/payments';
import { stripeClient } from '@/server/payments/stripe';
import { processStripeEvent } from '@/server/stripe-events';
import { parseWebhookSecrets, verifyStripeEvent } from '@/server/stripe-webhook-verify';

export const runtime = 'nodejs';

export async function POST(req: Request): Promise<Response> {
  if (paymentsMode() !== 'stripe') return new Response('Not found', { status: 404 });
  const body = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';
  const event = verifyStripeEvent(stripeClient(), body, sig, parseWebhookSecrets(env.stripeWebhookSecret()));
  if (!event) return Response.json({ ok: false, error: 'invalid_signature' }, { status: 400 });
  const out = await processStripeEvent(event);
  return Response.json(out.body, { status: out.status });
}
