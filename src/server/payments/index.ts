import 'server-only';
import { env } from '@/lib/env';
import { resolvePaymentsMode } from '@/lib/payments-mode';
import { createFakePayments } from './fake';
import { createStripePayments } from './stripe';
import type { PaymentsProvider } from './types';

export type { PaymentsProvider } from './types';

export function paymentsMode(): 'stripe' | 'fake' {
  return resolvePaymentsMode(env.paymentsProviderSetting(), env.stripeSecretKey(), process.env.NODE_ENV);
}

let override: PaymentsProvider | null = null;
let memo: { mode: 'stripe' | 'fake'; key: string | undefined; provider: PaymentsProvider } | null = null;

export function setPaymentsForTesting(p: PaymentsProvider | null): void {
  override = p;
  memo = null;
}

export function getPayments(): PaymentsProvider {
  if (override) return override;
  const mode = paymentsMode();
  const key = mode === 'stripe' ? env.stripeSecretKey() : undefined;
  if (memo && memo.mode === mode && memo.key === key) return memo.provider;
  let provider: PaymentsProvider;
  if (mode === 'stripe') {
    if (!key) throw new Error('PAYMENTS_PROVIDER=stripe requires STRIPE_SECRET_KEY');
    provider = createStripePayments(key);
  } else {
    provider = createFakePayments();
  }
  memo = { mode, key, provider };
  return provider;
}
