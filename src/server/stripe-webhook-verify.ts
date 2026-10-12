import type Stripe from 'stripe';

/**
 * Production Stripe needs two webhook endpoints pointing at the same URL — one for
 * platform events (checkout.session.completed) and one for Connect events
 * (account.updated) — and each has its own signing secret. STRIPE_WEBHOOK_SECRET
 * therefore accepts a comma-separated list.
 */
export function parseWebhookSecrets(raw: string): string[] {
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function verifyStripeEvent(stripe: Stripe, body: string, signature: string, secrets: string[]): Stripe.Event | null {
  for (const secret of secrets) {
    try {
      return stripe.webhooks.constructEvent(body, signature, secret);
    } catch {
      // try the next secret
    }
  }
  return null;
}
