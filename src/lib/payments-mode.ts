export type PaymentsMode = 'stripe' | 'fake';

/**
 * Pure resolver shared by the app and scripts. Fake payments never fail open in production:
 * without an explicit setting or a Stripe key, production refuses to start payments.
 */
export function resolvePaymentsMode(provider: string | undefined, stripeKey: string | undefined, nodeEnv: string | undefined): PaymentsMode {
  if (provider) {
    if (provider === 'stripe' || provider === 'fake') return provider;
    throw new Error(`Invalid PAYMENTS_PROVIDER "${provider}": expected "stripe" or "fake"`);
  }
  if (stripeKey) return 'stripe';
  if (nodeEnv === 'production') throw new Error('Payments not configured: set STRIPE_SECRET_KEY or PAYMENTS_PROVIDER=fake');
  return 'fake';
}
