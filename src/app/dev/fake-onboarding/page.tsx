import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { FakeOnboardingButton } from './FakeOnboardingButton';

export default async function FakeOnboardingPage({ searchParams }: { searchParams: Promise<{ account?: string; return?: string }> }) {
  if (paymentsMode() !== 'fake') notFound();
  const user = await requireUser();
  const { account, return: ret } = await searchParams;
  if (!account) notFound();
  const { data: rp } = await adminSupabase().from('reviewer_profiles').select('user_id').eq('stripe_account_id', account).eq('user_id', user.id).maybeSingle();
  if (!rp) notFound();
  const returnUrl = ret && ret.startsWith(env.appUrl()) ? ret : `${env.appUrl()}/reviewer/payouts?returned=1`;
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold">Test payout onboarding</h1>
      <p className="mb-4 rounded border border-amber-400 bg-amber-50 p-3 text-sm">
        Fake payments mode — no real bank details. Add Stripe keys to use Stripe Connect onboarding.
      </p>
      <FakeOnboardingButton account={account} returnUrl={returnUrl} />
    </main>
  );
}
