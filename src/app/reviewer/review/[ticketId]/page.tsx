import { requireReviewer } from '@/server/auth';
import { getResumeSignedUrl } from '@/server/resumes';
import { getReviewerTicket, getReviewResult } from '@/server/reviews';
import { PdfCanvas } from '@/components/PdfCanvas';
import { ReviewCanvas } from '@/components/ReviewCanvas';
import { ScopeBadge } from '@/components/ScopeBadge';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, Notice, Page, PageHeader } from '@/components/ui/Layout';

export default async function ReviewCanvasPage({ params }: { params: Promise<{ ticketId: string }> }) {
  const { reviewer } = await requireReviewer();
  const { ticketId } = await params;
  const ticket = await getReviewerTicket(reviewer.user_id, ticketId);
  if (!ticket) {
    return (
      <Page width="md">
        <EmptyState icon="lock" title="This review isn't assigned to you" action={<ButtonLink href="/reviewer" variant="tinted">Back to queue</ButtonLink>} />
        <h1 className="sr-only">This review isn&apos;t assigned to you</h1>
      </Page>
    );
  }

  if (ticket.status !== 'claimed') {
    const result = ticket.status === 'completed' || ticket.status === 'submitted' ? await getReviewResult(reviewer.user_id, ticketId) : null;
    const url = result ? await getResumeSignedUrl(reviewer.user_id, ticket.resumeId) : null;
    return (
      <Page width="xl" data-ticket-id={ticketId}>
        <PageHeader
          eyebrow="Read-only"
          title={
            <span className="flex flex-wrap items-center gap-3">
              Submitted review <ScopeBadge mode={ticket.mode} />
            </span>
          }
        />
        {!result ? (
          <Notice>This review is no longer active.</Notice>
        ) : (
          <>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
              {url?.ok ? <PdfCanvas url={url.data.url} pins={result.pins} /> : <div />}
              <ol className="flex flex-col gap-2 lg:sticky lg:top-20">
                {result.pins.map((p, i) => (
                  <li key={p.id} className="rounded-[1rem] border border-hairline bg-surface p-3.5 text-subhead">
                    <span className="flex items-center gap-2 text-footnote font-semibold text-label-2">
                      <span className="tabular flex h-5 w-5 items-center justify-center rounded-full bg-[#0071e3] text-[0.6875rem] font-bold text-white">{i + 1}</span>
                      Page {p.page}
                    </span>
                    <p className="mt-1.5 text-label">{p.note}</p>
                  </li>
                ))}
              </ol>
            </div>
            <section className="card flex flex-col gap-2 p-5 sm:p-6">
              <h2 className="text-title-3 text-label">Transcript</h2>
              <p className="max-w-[68ch] text-body whitespace-pre-wrap text-label">{result.finalText}</p>
              {result.summary && <p className="mt-2 text-subhead text-label-2">Summary: {result.summary}</p>}
            </section>
          </>
        )}
      </Page>
    );
  }

  const url = await getResumeSignedUrl(reviewer.user_id, ticket.resumeId);
  if (!url.ok) {
    return (
      <Page width="md">
        <Notice tone="error" role="alert">
          Could not load the resume. Refresh to try again.
        </Notice>
      </Page>
    );
  }
  return <ReviewCanvas ticket={ticket} resumeUrl={url.data.url} />;
}
