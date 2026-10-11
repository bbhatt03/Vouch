import { requireReviewer } from '@/server/auth';
import { adminSupabase } from '@/lib/supabase/admin';
import { formatCents } from '@/lib/pricing';
import { monthEarningsCents, syncAccountStatus } from '@/server/payouts';
import { startOnboardingAction } from '@/app/actions/payouts';

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<{ returned?: string; refresh?: string; error?: string }> }) {
  const { reviewer } = await requireReviewer();
  const sp = await searchParams;
  let enabled = reviewer.payouts_enabled;
  if (sp.returned === '1') {
    try {
      enabled = (await syncAccountStatus(reviewer.user_id)).payoutsEnabled;
    } catch (e) {
      // Stripe unreachable: keep showing the stored flag rather than crashing the page.
      console.error('syncAccountStatus failed', e);
    }
  }

  const [month, { data: done }] = await Promise.all([
    monthEarningsCents(reviewer.user_id),
    adminSupabase()
      .from('tickets')
      .select('id,submitted_at,reviewer_payout_cents,payout_status')
      .eq('reviewer_id', reviewer.user_id)
      .eq('status', 'completed')
      .order('submitted_at', { ascending: false }),
  ]);
  const rows = done ?? [];
  const paid = rows.filter((r) => r.payout_status === 'transferred').reduce((s, r) => s + r.reviewer_payout_cents, 0);
  const pending = rows.filter((r) => r.payout_status === 'pending_payout').reduce((s, r) => s + r.reviewer_payout_cents, 0);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-8">
      <h1 className="mb-2 text-2xl font-bold">Payouts</h1>
      <p className="mb-4 text-sm">Payments are for document feedback only. Referrals are never paid.</p>
      {sp.error && <p role="alert" className="mb-3 text-sm text-red-700">Could not start payout setup. Please try again.</p>}
      {sp.returned === '1' && !enabled && <p className="mb-3 text-sm">Payout setup is not finished yet. You can continue below.</p>}
      <p data-testid="payouts-status" className="mb-3 font-medium">{enabled ? 'Payouts enabled' : 'Payouts not set up'}</p>
      <form action={startOnboardingAction} className="mb-6">
        <button type="submit" data-testid="payouts-setup" className="rounded bg-black px-4 py-2 text-white">
          {enabled ? 'Update payout details' : 'Set up payouts'}
        </button>
      </form>
      <dl className="mb-6 grid grid-cols-3 gap-3 text-sm">
        <div><dt>This month</dt><dd data-testid="payouts-month" className="font-semibold">{formatCents(month)}</dd></div>
        <div><dt>Paid out</dt><dd data-testid="payouts-paid" className="font-semibold">{formatCents(paid)}</dd></div>
        <div><dt>Pending</dt><dd data-testid="payouts-pending" className="font-semibold">{formatCents(pending)}</dd></div>
      </dl>
      <h2 className="mb-2 text-lg font-semibold">Completed reviews</h2>
      {rows.length === 0 ? (
        <p className="text-sm">No completed reviews yet.</p>
      ) : (
        <ul className="divide-y rounded border">
          {rows.map((r) => (
            <li key={r.id} data-testid="payout-row" className="flex justify-between gap-4 p-3 text-sm">
              <span>{r.submitted_at ? new Date(r.submitted_at).toLocaleDateString('en-US') : ''} · {formatCents(r.reviewer_payout_cents)}</span>
              <span>{r.payout_status === 'transferred' ? 'Paid out' : r.payout_status === 'pending_payout' ? 'Pending — finish payout setup' : '—'}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
