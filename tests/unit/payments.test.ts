import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { paymentsMode, getPayments, setPaymentsForTesting } from '@/server/payments';
import type { PaymentsProvider } from '@/server/payments/types';
import { fakeCalls } from '@/server/payments/fake';
afterEach(() => { vi.unstubAllEnvs(); });
beforeEach(() => { delete process.env.PAYMENTS_PROVIDER; delete process.env.STRIPE_SECRET_KEY; process.env.APP_URL = 'http://localhost:3000'; setPaymentsForTesting(null); fakeCalls.length = 0; });
describe('payments', () => {
  it('defaults to fake without a stripe key', () => expect(paymentsMode()).toBe('fake'));
  it('uses stripe when a key is present', () => { process.env.STRIPE_SECRET_KEY = 'sk_test_x'; expect(paymentsMode()).toBe('stripe'); });
  it('explicit setting wins', () => { process.env.STRIPE_SECRET_KEY = 'sk_test_x'; process.env.PAYMENTS_PROVIDER = 'fake'; expect(paymentsMode()).toBe('fake'); });
  it('fake checkout points at the dev page and records calls', async () => {
    const r = await getPayments().createCheckout({ ticketId: 't1', lineItems: [], successUrl: 's', cancelUrl: 'c' });
    expect(r.url).toMatch(/^http:\/\/localhost:3000\/dev\/fake-checkout\?session=fake_cs_.+&ticket=t1$/);
    expect(fakeCalls.map(c => c.op)).toEqual(['createCheckout']);
  });
  it('fake records the refund idempotency key', async () => {
    await getPayments().refund({ paymentIntentId: 'pi_1', amountCents: 100, idempotencyKey: 'refund:full:t1' });
    expect(fakeCalls[0]).toMatchObject({ op: 'refund', args: { idempotencyKey: 'refund:full:t1' } });
  });
  it('memoizes the provider for the same mode', () => {
    expect(getPayments()).toBe(getPayments());
  });
  it('setPaymentsForTesting overrides the provider', () => {
    const fake = { name: 'fake' } as unknown as PaymentsProvider;
    setPaymentsForTesting(fake);
    expect(getPayments()).toBe(fake);
  });
  it('throws when stripe is forced without a key', () => {
    process.env.PAYMENTS_PROVIDER = 'stripe';
    expect(() => getPayments()).toThrow(/STRIPE_SECRET_KEY/);
  });
  it('fails closed in production without a provider or key', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => paymentsMode()).toThrow('Payments not configured: set STRIPE_SECRET_KEY or PAYMENTS_PROVIDER=fake');
    expect(() => getPayments()).toThrow(/Payments not configured/);
  });
  it('production works with an explicit fake provider or a stripe key', () => {
    vi.stubEnv('NODE_ENV', 'production');
    process.env.PAYMENTS_PROVIDER = 'fake';
    expect(paymentsMode()).toBe('fake');
    delete process.env.PAYMENTS_PROVIDER;
    process.env.STRIPE_SECRET_KEY = 'sk_test_x';
    expect(paymentsMode()).toBe('stripe');
  });
  it('rejects invalid PAYMENTS_PROVIDER values', () => {
    process.env.PAYMENTS_PROVIDER = 'paypal';
    expect(() => paymentsMode()).toThrow(/Invalid PAYMENTS_PROVIDER/);
    process.env.PAYMENTS_PROVIDER = 'FAKE';
    expect(() => paymentsMode()).toThrow(/Invalid PAYMENTS_PROVIDER/);
  });
});
