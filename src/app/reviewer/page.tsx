import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireReviewer } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { getReviewerQueue } from '@/server/matching';
import { getReviewerDashboard } from '@/server/reviewer';
import { formatCents } from '@/lib/pricing';
import { Countdown } from '@/components/Countdown';
import { QueueList } from '@/components/QueueList';
import { ReviewerSettingsToggles } from '@/components/ReviewerSettingsToggles';
import { ScopeBadge } from '@/components/ScopeBadge';

export default async function ReviewerDashboard({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const { submitted } = await searchParams;
  const { reviewer } = await requireReviewer();
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from('reviewer_tags')
    .select('tag_id, tags!inner(kind)')
    .eq('reviewer_id', reviewer.user_id)
    .eq('tags.kind', 'role')
    .limit(1);
  if (!data || data.length === 0) redirect('/reviewer/tags');

  const [dash, queue] = await Promise.all([getReviewerDashboard(reviewer.user_id), getReviewerQueue(reviewer.user_id)]);
  const slotStatus =
    dash.status === 'vacation' ? 'Queue status: Vacation' : `Queue status: Active (${dash.activeTickets.length}/${dash.maxSlots} slots)`;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-8">
      <h1 className="text-2xl font-bold">Reviewer Dashboard</h1>
      {submitted === '1' && (
        <p data-testid="toast" className="rounded border border-green-600 p-3 text-sm">
          Review submitted
        </p>
      )}

      <section className="flex flex-col gap-2 rounded-lg border p-4">
        <p className="text-sm">
          {dash.companyName} · <span className="font-medium">{dash.alias}</span>
        </p>
        <p data-testid="slot-status" className="text-sm">{slotStatus}</p>
        <p data-testid="month-earnings" className="text-sm">Earnings this month: {formatCents(dash.monthEarningsCents)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">My verified tags</h2>
          {dash.tags.map((t) => (
            <span key={t.id} className="rounded-full border px-2 py-0.5 text-xs">
              {t.label}
            </span>
          ))}
          <Link href="/reviewer/tags" className="text-sm underline">
            Edit tags
          </Link>
        </div>
        <ReviewerSettingsToggles autoAccept={dash.autoAccept} status={dash.status} />
        <Link href="/reviewer/dictation-check" className="w-fit text-sm underline">
          Test your microphone
        </Link>
        {!dash.payoutsEnabled && (
          <Link href="/reviewer/payouts" className="w-fit text-sm underline">
            Set up payouts to receive earnings
          </Link>
        )}
      </section>

      {dash.activeTickets.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="sec-progress">
          <h2 id="sec-progress" className="text-lg font-semibold">In progress</h2>
          <ul className="flex flex-col gap-2">
            {dash.activeTickets.map((t) => (
              <li key={t.id} data-testid="active-ticket" className="flex items-center gap-3 rounded-lg border p-3 text-sm">
                <ScopeBadge mode={t.mode} />
                {t.hardDeadline && (
                  <span>
                    Due in <Countdown deadline={t.hardDeadline} />
                  </span>
                )}
                <Link href={`/reviewer/review/${t.id}`} className="ml-auto underline">
                  Continue review
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="sec-available">
        <h2 id="sec-available" className="text-lg font-semibold">Available tickets</h2>
        <QueueList initial={queue} />
      </section>
    </main>
  );
}
