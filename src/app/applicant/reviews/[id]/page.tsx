import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { getApplicantTicket } from '@/server/tickets';
import Link from 'next/link';
import { getReviewResult } from '@/server/reviews';
import { ReviewResultView } from '@/components/ReviewResultView';
import { EXPRESS_REFUND_CENTS, V2_TOKEN_REFUND_CENTS } from '@/lib/pricing';
import { getResumeSignedUrl } from '@/server/resumes';
import { now } from '@/lib/clock';
import { timeRemaining, type TicketStatus } from '@/lib/sla';
import { formatCents } from '@/lib/pricing';
import { StatusBadge } from '@/components/StatusBadge';
import { ScopeBadge } from '@/components/ScopeBadge';
import { Icon } from '@/components/ui/Icon';
import { IconTile, Notice, Page, PageHeader } from '@/components/ui/Layout';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STEPS: { label: string; reached: (s: TicketStatus) => boolean }[] = [
  { label: 'Paid', reached: (s) => ['queued', 'claimed', 'submitted', 'completed'].includes(s) },
  { label: 'In queue', reached: (s) => ['queued', 'claimed', 'submitted', 'completed'].includes(s) },
  { label: 'In review', reached: (s) => ['claimed', 'submitted', 'completed'].includes(s) },
  { label: 'Completed', reached: (s) => ['submitted', 'completed'].includes(s) },
];

export default async function ReviewDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { paid } = await searchParams;
  if (!UUID.test(id)) notFound();
  const t = await getApplicantTicket(user.id, id);
  if (!t) notFound();
  const preview = await getResumeSignedUrl(user.id, t.resumeId);
  const current = now();
  const weights = t.roleWeights.map((r) => `${r.weight}% ${r.label}`).join(' / ');
  const result = t.status === 'completed' || t.status === 'submitted' ? await getReviewResult(user.id, id) : null;
  const eligibleV2 = t.status === 'completed' && t.v2Token && !t.v2TokenUsed;
  const expressRefunded = t.status === 'completed' && t.express && t.refundedCents >= EXPRESS_REFUND_CENTS;
  const terminal = ['refunded', 'cancelled'].includes(t.status);

  const reachedCount = STEPS.filter((st) => st.reached(t.status)).length;

  return (
    <Page width="xl">
      <PageHeader
        eyebrow={
          <Link href="/applicant" className="inline-flex items-center gap-1 normal-case tracking-normal text-accent hover:underline">
            <Icon name="chevronRight" size={14} className="rotate-180" />
            Active Reviews
          </Link>
        }
        title="Review details"
        actions={
          preview.ok && (
            <a href={preview.data.url} target="_blank" rel="noopener" className="btn btn-secondary btn-sm">
              <Icon name="doc" size={16} />
              Download redacted preview
            </a>
          )
        }
      />
      {paid === '1' && (
        <Notice tone="success" data-testid="paid-banner">
          Payment received — your review is in the queue.
        </Notice>
      )}

      <section className="card flex flex-col gap-5 p-5 sm:p-6" aria-label="Order">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="mr-1 text-title-3 text-label">{t.companyName ?? 'Any company'}</span>
          <ScopeBadge mode={t.mode} />
          <StatusBadge status={t.status} />
          {t.express && (
            <span className="pill pill-warning">
              <Icon name="bolt" size={13} />
              Priority Express
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 text-subhead text-label-2">
          {t.parentTicketId && (
            <p data-testid="v2-parent">
              V2 of{' '}
              <Link href={`/applicant/reviews/${t.parentTicketId}`} className="link">
                the original review
              </Link>
            </p>
          )}
          {weights && (
            <p data-testid="role-weights" className="text-label">
              {weights}
            </p>
          )}
          {t.reviewerAlias && (
            <p data-testid="reviewer-alias" className="flex items-center gap-1.5">
              <Icon name="person" size={15} />
              Matched to {t.reviewerAlias}
            </p>
          )}
          <p className="flex items-center gap-1.5">
            <Icon name="lock" size={15} className="text-success" />
            All PII masked (name, contact, links hidden)
          </p>
        </div>

        {!terminal && t.status !== 'draft' && t.status !== 'pending_payment' && (
          <ol data-testid="status-timeline" className="grid grid-cols-4 gap-1 border-t border-separator pt-5">
            {STEPS.map((st, i) => {
              const reached = st.reached(t.status);
              const current = i === reachedCount - 1;
              return (
                <li key={st.label} className="relative flex flex-col items-center gap-2 text-center">
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-3 right-1/2 h-0.5 w-full -translate-y-1/2 rounded-full ${reached ? 'bg-accent-fill' : 'bg-fill-strong'}`}
                    />
                  )}
                  <span
                    className={`relative flex h-6 w-6 items-center justify-center rounded-full ${
                      reached ? 'bg-accent-fill text-white' : 'bg-surface text-label-3 ring-2 ring-fill-strong ring-inset'
                    } ${current ? 'shadow-[0_0_0_5px_var(--accent-tint)]' : ''}`}
                  >
                    {reached && <Icon name="check" size={14} strokeWidth={2.6} />}
                  </span>
                  <span className={`text-footnote ${reached ? 'font-semibold text-label' : 'text-label-2'}`}>
                    <span className="sr-only">{reached ? 'Done: ' : 'Upcoming: '}</span>
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {(t.status === 'queued' || t.status === 'claimed') && (
          <ul data-testid="deadlines" className="flex flex-col gap-2 rounded-xl bg-fill-2 p-4 text-subhead text-label">
            {t.expressDeadline && (
              <li className="flex items-start gap-2">
                <Icon name="bolt" size={16} className="mt-0.5 flex-none text-warning" />
                <span>
                  Express deadline: {new Date(t.expressDeadline).toLocaleString()} ({timeRemaining(new Date(t.expressDeadline), current)} left)
                </span>
              </li>
            )}
            {t.hardDeadline && (
              <li className="flex items-start gap-2">
                <Icon name="clock" size={16} className="mt-0.5 flex-none text-accent" />
                <span>
                  Final deadline: {new Date(t.hardDeadline).toLocaleString()} ({timeRemaining(new Date(t.hardDeadline), current)} left)
                </span>
              </li>
            )}
          </ul>
        )}
      </section>

      {terminal && (
        <Notice tone={t.status === 'cancelled' ? 'neutral' : 'warning'} data-testid="terminal-note">
          {t.status === 'cancelled'
            ? 'This order was cancelled.'
            : t.refundPendingCents > 0
              ? `Refund of ${formatCents(t.refundPendingCents)} is processing.`
              : t.parentTicketId
                ? `V2 token refunded (${formatCents(V2_TOKEN_REFUND_CENTS)}) — your reviewer couldn't complete the revision in time.`
                : `Refunded ${formatCents(t.refundedCents)} — no reviewer completed this in time.`}
        </Notice>
      )}

      {expressRefunded && (
        <Notice tone="info" data-testid="express-refund">
          {t.refundPendingCents > 0
            ? `Refund of ${formatCents(t.refundPendingCents)} is processing — your review arrived after the 24h express deadline.`
            : `Express fee refunded (${formatCents(EXPRESS_REFUND_CENTS)}) — review arrived after 24h.`}
        </Notice>
      )}

      {eligibleV2 && (
        <div className="card flex flex-wrap items-center gap-4 p-5">
          <IconTile name="sparkles" />
          <div className="min-w-0 flex-1">
            <p className="text-headline text-label">Revised your resume?</p>
            <p className="text-footnote text-label-2">Your V2 token sends the new draft to the same reviewer.</p>
          </div>
          <Link href={`/applicant/reviews/${id}/v2`} className="btn btn-primary btn-sm">
            Submit revised draft (V2)
          </Link>
        </div>
      )}

      {result && preview.ok && (
        <ReviewResultView url={preview.data.url} pins={result.pins} segments={result.segments} summary={result.summary} reviewerAlias={t.reviewerAlias} />
      )}
    </Page>
  );
}
