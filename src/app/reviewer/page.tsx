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
import { Icon } from '@/components/ui/Icon';
import { Notice, Page, PageHeader, SectionTitle, Stat } from '@/components/ui/Layout';
import { Toast } from '@/components/ui/motion';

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

  const inUse = dash.activeTickets.length;

  return (
    <Page>
      <PageHeader
        title="Reviewer Dashboard"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            <Icon name="building" size={16} />
            {dash.companyName} · <span className="font-medium text-label">{dash.alias}</span>
          </span>
        }
        actions={
          <Link href="/reviewer/dictation-check" className="btn btn-secondary btn-sm">
            <Icon name="mic" size={16} />
            Test your microphone
          </Link>
        }
      />
      {submitted === '1' && <Toast data-testid="toast">Review submitted</Toast>}

      {!dash.payoutsEnabled && (
        <Notice tone="warning" icon="wallet">
          <Link href="/reviewer/payouts" className="font-medium text-label underline-offset-2 hover:underline">
            Set up payouts to receive earnings
          </Link>
          <span className="block text-footnote text-label-2">Earnings are held safely until payouts are set up.</span>
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-[1fr_1fr_1.35fr]">
        <Stat label="Queue status" value={dash.status === 'vacation' ? 'Vacation' : 'Active'} data-testid="slot-status">
          {dash.status !== 'vacation' && (
            <span className="mt-1 flex items-center gap-2 text-footnote text-label-2">
              <span className="flex gap-1" aria-hidden="true">
                {Array.from({ length: dash.maxSlots }, (_, i) => (
                  <span key={i} className={`h-1.5 w-5 rounded-full ${i < inUse ? 'bg-accent-fill' : 'bg-fill-strong'}`} />
                ))}
              </span>
              ({inUse}/{dash.maxSlots} slots)
            </span>
          )}
        </Stat>
        <Stat label="Earnings this month" value={formatCents(dash.monthEarningsCents)} data-testid="month-earnings">
          <Link href="/reviewer/payouts" className="link mt-1 w-fit text-footnote">
            View payouts
          </Link>
        </Stat>
        <div className="card px-4 py-2 sm:px-5">
          <ReviewerSettingsToggles autoAccept={dash.autoAccept} status={dash.status} />
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-4 sm:px-5">
        <h2 className="mr-2 flex items-center gap-2 text-subhead font-semibold text-label">
          <Icon name="tag" size={16} className="text-accent" />
          My verified tags
        </h2>
        {dash.tags.map((t) => (
          <span key={t.id} className="pill">
            {t.label}
          </span>
        ))}
        <Link href="/reviewer/tags" className="link ml-auto text-subhead">
          Edit tags
        </Link>
      </div>

      {dash.activeTickets.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="sec-progress">
          <SectionTitle id="sec-progress">In progress</SectionTitle>
          <ul className="list-group">
            {dash.activeTickets.map((t) => (
              <li key={t.id} data-testid="active-ticket" className="flex flex-wrap items-center gap-3 px-4 py-3.5 text-subhead sm:px-5">
                <ScopeBadge mode={t.mode} />
                {t.hardDeadline && (
                  <span className="inline-flex items-center gap-1.5 text-label-2">
                    <Icon name="clock" size={15} className="text-accent" />
                    Due in <Countdown deadline={t.hardDeadline} />
                  </span>
                )}
                <Link href={`/reviewer/review/${t.id}`} className="btn btn-primary btn-sm ml-auto">
                  Continue review
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="sec-available">
        <SectionTitle id="sec-available">Available tickets</SectionTitle>
        <QueueList initial={queue} />
      </section>
    </Page>
  );
}
