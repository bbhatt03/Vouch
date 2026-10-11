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

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold">Review details</h1>
      {paid === '1' && (
        <p data-testid="paid-banner" className="mb-4 rounded border border-green-500 bg-green-50 p-3 text-sm">
          Payment received — your review is in the queue.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="font-medium">{t.companyName ?? 'Any company'}</span>
        <ScopeBadge mode={t.mode} />
        <StatusBadge status={t.status} />
        {t.express && <span className="rounded border px-2 py-0.5 text-xs">Priority Express</span>}
      </div>
      {t.parentTicketId && (
        <p data-testid="v2-parent" className="mb-2 text-sm">
          V2 of <Link href={`/applicant/reviews/${t.parentTicketId}`} className="underline">the original review</Link>
        </p>
      )}
      {weights && <p data-testid="role-weights" className="mb-2 text-sm">{weights}</p>}
      {t.reviewerAlias && <p data-testid="reviewer-alias" className="mb-2 text-sm">Matched to {t.reviewerAlias}</p>}
      <p className="mb-4 text-sm">🔒 All PII masked (name, contact, links hidden)</p>

      {!terminal && t.status !== 'draft' && t.status !== 'pending_payment' && (
        <ol data-testid="status-timeline" className="mb-4 flex flex-wrap gap-4 text-sm">
          {STEPS.map((s) => (
            <li key={s.label} className={s.reached(t.status) ? 'font-semibold' : 'text-gray-500'}>
              {s.reached(t.status) ? '●' : '○'} {s.label}
            </li>
          ))}
        </ol>
      )}
      {terminal && (
        <p data-testid="terminal-note" className="mb-4 text-sm">
          {t.status === 'cancelled'
            ? 'This order was cancelled.'
            : t.refundPendingCents > 0
              ? `Refund of ${formatCents(t.refundPendingCents)} is processing.`
              : t.parentTicketId
                ? `V2 token refunded (${formatCents(V2_TOKEN_REFUND_CENTS)}) — your reviewer couldn't complete the revision in time.`
                : `Refunded ${formatCents(t.refundedCents)} — no reviewer completed this in time.`}
        </p>
      )}

      {(t.status === 'queued' || t.status === 'claimed') && (
        <ul data-testid="deadlines" className="mb-4 space-y-1 text-sm">
          {t.expressDeadline && <li>Express deadline: {new Date(t.expressDeadline).toLocaleString()} ({timeRemaining(new Date(t.expressDeadline), current)} left)</li>}
          {t.hardDeadline && <li>Final deadline: {new Date(t.hardDeadline).toLocaleString()} ({timeRemaining(new Date(t.hardDeadline), current)} left)</li>}
        </ul>
      )}

      {expressRefunded && (
        <p data-testid="express-refund" className="mb-4 text-sm">
          {t.refundPendingCents > 0
            ? `Refund of ${formatCents(t.refundPendingCents)} is processing — your review arrived after the 24h express deadline.`
            : `Express fee refunded (${formatCents(EXPRESS_REFUND_CENTS)}) — review arrived after 24h.`}
        </p>
      )}

      {result && preview.ok && (
        <div className="mb-4">
          <ReviewResultView url={preview.data.url} pins={result.pins} segments={result.segments} summary={result.summary} reviewerAlias={t.reviewerAlias} />
        </div>
      )}

      {eligibleV2 && (
        <Link href={`/applicant/reviews/${id}/v2`} className="mb-4 inline-block rounded bg-foreground px-4 py-2 text-sm text-background">
          Submit revised draft (V2)
        </Link>
      )}

      {preview.ok && (
        <a href={preview.data.url} target="_blank" rel="noopener" className="text-sm underline">
          Download redacted preview
        </a>
      )}
    </main>
  );
}
