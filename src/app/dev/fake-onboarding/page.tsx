import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { FakeOnboardingButton } from './FakeOnboardingButton';
import { IconTile, Notice, Page } from '@/components/ui/Layout';

export default async function FakeOnboardingPage({ searchParams }: { searchParams: Promise<{ account?: string; return?: string }> }) {
  if (paymentsMode() !== 'fake') notFound();
  const user = await requireUser();
  const { account, return: ret } = await searchParams;
  if (!account) notFound();
  const { data: rp } = await adminSupabase().from('reviewer_profiles').select('user_id').eq('stripe_account_id', account).eq('user_id', user.id).maybeSingle();
  if (!rp) notFound();
  const returnUrl = ret && ret.startsWith(env.appUrl()) ? ret : `${env.appUrl()}/reviewer/payouts?returned=1`;
  return (
    <Page width="sm">
      <div className="flex flex-col items-center gap-3 text-center">
        <IconTile name="wallet" size="lg" />
        <h1 className="text-title-2 text-label">Test payout onboarding</h1>
      </div>
      <Notice tone="warning">Fake payments mode — no real bank details. Add Stripe keys to use Stripe Connect onboarding.</Notice>
      <FakeOnboardingButton account={account} returnUrl={returnUrl} />
    </Page>
  );
}
