import { requireReviewer } from '@/server/auth';
import { adminSupabase } from '@/lib/supabase/admin';
import { formatCents } from '@/lib/pricing';
import { monthEarningsCents, syncAccountStatus } from '@/server/payouts';
import { startOnboardingAction } from '@/app/actions/payouts';
import { EmptyState, IconTile, Notice, Page, PageHeader, SectionTitle } from '@/components/ui/Layout';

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
    <Page width="md">
      <PageHeader title="Payouts" subtitle="Payments are for document feedback only. Referrals are never paid." />
      {sp.error && (
        <Notice tone="error" role="alert">
          Could not start payout setup. Please try again.
        </Notice>
      )}
      {sp.returned === '1' && !enabled && <Notice tone="warning">Payout setup is not finished yet. You can continue below.</Notice>}

      <div className="card flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <IconTile name={enabled ? 'checkCircle' : 'wallet'} tone={enabled ? 'success' : 'warning'} size="lg" />
        <div className="min-w-0 flex-1">
          <p data-testid="payouts-status" className="text-headline text-label">
            {enabled ? 'Payouts enabled' : 'Payouts not set up'}
          </p>
          <p className="text-footnote text-label-2">
            {enabled ? 'Earnings transfer to your account when a review is completed.' : 'Earnings are held until you connect a payout account.'}
          </p>
        </div>
        <form action={startOnboardingAction}>
          <button type="submit" data-testid="payouts-setup" className={enabled ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}>
            {enabled ? 'Update payout details' : 'Set up payouts'}
          </button>
        </form>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        {(
          [
            ['This month', month, 'payouts-month'],
            ['Paid out', paid, 'payouts-paid'],
            ['Pending', pending, 'payouts-pending'],
          ] as const
        ).map(([label, cents, id]) => (
          <div key={id} className="card flex flex-col gap-1 p-4">
            <dt className="text-footnote font-medium text-label-2">{label}</dt>
            <dd data-testid={id} className="tabular text-title-3 text-label sm:text-title-2">
              {formatCents(cents)}
            </dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-3" aria-labelledby="done-h">
        <SectionTitle id="done-h">Completed reviews</SectionTitle>
        {rows.length === 0 ? (
          <EmptyState icon="wallet" title="No completed reviews yet." />
        ) : (
          <ul className="list-group">
            {rows.map((r) => (
              <li key={r.id} data-testid="payout-row" className="flex items-center justify-between gap-4 px-5 py-3.5 text-subhead">
                <span className="text-label">
                  <span className="tabular font-medium">{formatCents(r.reviewer_payout_cents)}</span>
                  <span className="text-label-2"> · {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString('en-US') : ''}</span>
                </span>
                <span
                  className={`pill ${r.payout_status === 'transferred' ? 'pill-success' : r.payout_status === 'pending_payout' ? 'pill-warning' : ''}`}
                >
                  {r.payout_status === 'transferred' ? 'Paid out' : r.payout_status === 'pending_payout' ? 'Pending: finish payout setup' : 'Not paid out'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
