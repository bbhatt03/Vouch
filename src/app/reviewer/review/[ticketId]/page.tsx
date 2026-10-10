import { requireReviewer } from '@/server/auth';
import { getResumeSignedUrl } from '@/server/resumes';
import { getReviewerTicket, getReviewResult } from '@/server/reviews';
import { PdfCanvas } from '@/components/PdfCanvas';
import { ReviewCanvas } from '@/components/ReviewCanvas';
import { ScopeBadge } from '@/components/ScopeBadge';

export default async function ReviewCanvasPage({ params }: { params: Promise<{ ticketId: string }> }) {
  const { reviewer } = await requireReviewer();
  const { ticketId } = await params;
  const ticket = await getReviewerTicket(reviewer.user_id, ticketId);
  if (!ticket) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
        <h1 className="text-2xl font-bold">This review isn&apos;t assigned to you</h1>
      </main>
    );
  }

  if (ticket.status !== 'claimed') {
    const result = ticket.status === 'completed' || ticket.status === 'submitted' ? await getReviewResult(reviewer.user_id, ticketId) : null;
    const url = result ? await getResumeSignedUrl(reviewer.user_id, ticket.resumeId) : null;
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-6 py-8" data-ticket-id={ticketId}>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          Submitted review <ScopeBadge mode={ticket.mode} />
        </h1>
        {!result ? (
          <p className="text-sm">This review is no longer active.</p>
        ) : (
          <>
            {url?.ok && <PdfCanvas url={url.data.url} pins={result.pins} />}
            <ol className="flex flex-col gap-1 text-sm">
              {result.pins.map((p, i) => (
                <li key={p.id}>
                  {i + 1}. (p{p.page}) {p.note}
                </li>
              ))}
            </ol>
            <h2 className="font-semibold">Transcript</h2>
            <p className="whitespace-pre-wrap text-sm">{result.finalText}</p>
            {result.summary && <p className="text-sm">Summary: {result.summary}</p>}
          </>
        )}
      </main>
    );
  }

  const url = await getResumeSignedUrl(reviewer.user_id, ticket.resumeId);
  if (!url.ok) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
        <p role="alert">Could not load the resume. Refresh to try again.</p>
      </main>
    );
  }
  return <ReviewCanvas ticket={ticket} resumeUrl={url.data.url} />;
}
