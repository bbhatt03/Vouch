'use server';
import { redirect } from 'next/navigation';
import { requireReviewer } from '@/server/auth';
import { startOnboarding } from '@/server/payouts';

export async function startOnboardingAction(): Promise<void> {
  const { reviewer } = await requireReviewer();
  const r = await startOnboarding(reviewer.user_id);
  if (!r.ok) redirect(`/reviewer/payouts?error=${encodeURIComponent(r.error.code)}`);
  redirect(r.data.url);
}
