import 'server-only';
import { randomUUID } from 'node:crypto';
import { env } from '@/lib/env';
import type { PaymentsProvider } from './types';

export type FakeCall = {
  op: 'createCheckout' | 'expireCheckout' | 'transfer' | 'refund' | 'createConnectAccount' | 'onboardingLink' | 'getAccountStatus';
  args: unknown;
};

/** Appended on every call; tests inspect/clear it. */
export const fakeCalls: FakeCall[] = [];

export function createFakePayments(): PaymentsProvider {
  return {
    name: 'fake',
    async createCheckout(req) {
      fakeCalls.push({ op: 'createCheckout', args: req });
      const sessionId = `fake_cs_${randomUUID()}`;
      return {
        sessionId,
        url: `${env.appUrl()}/dev/fake-checkout?session=${sessionId}&ticket=${req.ticketId}`,
      };
    },
    async expireCheckout(sessionId) {
      fakeCalls.push({ op: 'expireCheckout', args: { sessionId } });
      return { expired: true };
    },
    async transfer(req) {
      fakeCalls.push({ op: 'transfer', args: req });
      return { transferId: `fake_tr_${randomUUID()}` };
    },
    async refund(req) {
      fakeCalls.push({ op: 'refund', args: req });
      return { refundId: `fake_re_${randomUUID()}` };
    },
    async createConnectAccount(req) {
      fakeCalls.push({ op: 'createConnectAccount', args: req });
      return { accountId: `fake_acct_${randomUUID()}` };
    },
    async onboardingLink(req) {
      fakeCalls.push({ op: 'onboardingLink', args: req });
      return {
        url: `${env.appUrl()}/dev/fake-onboarding?account=${req.accountId}&return=${encodeURIComponent(req.returnUrl)}`,
      };
    },
    async getAccountStatus(accountId) {
      fakeCalls.push({ op: 'getAccountStatus', args: { accountId } });
      return { payoutsEnabled: true };
    },
  };
}
