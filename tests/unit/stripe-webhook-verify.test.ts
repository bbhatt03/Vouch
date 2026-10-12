import { describe, it, expect } from 'vitest';
import Stripe from 'stripe';
import { verifyStripeEvent, parseWebhookSecrets } from '@/server/stripe-webhook-verify';

const stripe = new Stripe('sk_test_dummy');
const payload = JSON.stringify({ id: 'evt_1', object: 'event', type: 'account.updated', data: { object: {} } });
const sign = (secret: string) => stripe.webhooks.generateTestHeaderString({ payload, secret });

describe('stripe webhook verification', () => {
  it('parses comma-separated secrets, ignoring blanks', () => {
    expect(parseWebhookSecrets(' whsec_a , whsec_b,, ')).toEqual(['whsec_a', 'whsec_b']);
  });
  it('accepts an event signed by any configured secret (platform or Connect endpoint)', () => {
    const event = verifyStripeEvent(stripe, payload, sign('whsec_connect'), ['whsec_platform', 'whsec_connect']);
    expect(event?.id).toBe('evt_1');
  });
  it('rejects an event signed by an unknown secret', () => {
    expect(verifyStripeEvent(stripe, payload, sign('whsec_other'), ['whsec_platform'])).toBeNull();
  });
});
