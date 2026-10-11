import 'server-only';
import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';
import { env } from '@/lib/env';
import type { PaymentsProvider } from './types';

export function createStripePayments(secretKey: string): PaymentsProvider {
  const stripe = new Stripe(secretKey);
  return {
    name: 'stripe',
    async createCheckout({ ticketId, lineItems, successUrl, cancelUrl, expiresAt }) {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: lineItems.map((li) => ({
          quantity: 1,
          price_data: { currency: 'usd', unit_amount: li.priceCents, product_data: { name: li.label } },
        })),
        success_url: successUrl,
        cancel_url: cancelUrl,
        ...(expiresAt ? { expires_at: Math.floor(expiresAt.getTime() / 1000) } : {}),
        metadata: { ticket_id: ticketId },
        payment_intent_data: { metadata: { ticket_id: ticketId }, transfer_group: ticketId },
      }, { idempotencyKey: `checkout:${ticketId}:${randomUUID()}` });
      if (!session.url) throw new Error('Stripe checkout session has no url');
      return { sessionId: session.id, url: session.url };
    },
    async expireCheckout(sessionId) {
      const s = await stripe.checkout.sessions.retrieve(sessionId);
      if (s.status === 'complete') return { expired: false };
      if (s.status === 'expired') return { expired: true };
      await stripe.checkout.sessions.expire(sessionId);
      return { expired: true };
    },
    async transfer({ amountCents, destinationAccountId, ticketId, paymentIntentId }) {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      const charge = typeof pi.latest_charge === 'string' ? pi.latest_charge : pi.latest_charge?.id;
      if (!charge) throw new Error(`PaymentIntent ${paymentIntentId} has no charge to transfer from`);
      const t = await stripe.transfers.create({
        amount: amountCents,
        currency: 'usd',
        destination: destinationAccountId,
        transfer_group: ticketId,
        source_transaction: charge,
        metadata: { ticket_id: ticketId },
      }, { idempotencyKey: `transfer:${ticketId}` });
      return { transferId: t.id };
    },
    async refund({ paymentIntentId, amountCents, idempotencyKey }) {
      const r = await stripe.refunds.create({ payment_intent: paymentIntentId, amount: amountCents }, { idempotencyKey });
      return { refundId: r.id };
    },
    async createConnectAccount({ userId }) {
      const acct = await stripe.accounts.create({
        type: 'express',
        country: 'US',
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        metadata: { user_id: userId },
      });
      return { accountId: acct.id };
    },
    async onboardingLink({ accountId, returnUrl, refreshUrl }) {
      const link = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: refreshUrl,
        return_url: returnUrl,
        type: 'account_onboarding',
      });
      return { url: link.url };
    },
    async getAccountStatus(accountId) {
      const acct = await stripe.accounts.retrieve(accountId);
      return { payoutsEnabled: !!acct.payouts_enabled };
    },
  };
}

let client: Stripe | null = null;
export function stripeClient(): Stripe {
  if (!client) {
    const key = env.stripeSecretKey();
    if (!key) throw new Error('Missing env STRIPE_SECRET_KEY');
    client = new Stripe(key);
  }
  return client;
}
