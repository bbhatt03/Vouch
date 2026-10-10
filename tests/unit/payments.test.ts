import { describe, it, expect, beforeEach } from 'vitest';
import { paymentsMode, getPayments, setPaymentsForTesting } from '@/server/payments';
import { fakeCalls } from '@/server/payments/fake';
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
});
