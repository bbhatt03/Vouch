import 'server-only';
import type { LineItem } from '@/lib/pricing';

export interface PaymentsProvider {
  name: 'stripe' | 'fake';
  createCheckout(req: { ticketId: string; lineItems: LineItem[]; successUrl: string; cancelUrl: string; expiresAt?: Date }): Promise<{ sessionId: string; url: string }>;
  /** Expires an unpaid checkout session. expired:false means it was already paid. */
  expireCheckout(sessionId: string): Promise<{ expired: boolean }>;
  transfer(req: { amountCents: number; destinationAccountId: string; ticketId: string; paymentIntentId: string }): Promise<{ transferId: string }>;
  refund(req: { paymentIntentId: string; amountCents: number; idempotencyKey: string }): Promise<{ refundId: string }>;
  createConnectAccount(req: { userId: string }): Promise<{ accountId: string }>;
  onboardingLink(req: { accountId: string; returnUrl: string; refreshUrl: string }): Promise<{ url: string }>;
  getAccountStatus(accountId: string): Promise<{ payoutsEnabled: boolean }>;
}
