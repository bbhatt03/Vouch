import { requireReviewer } from '@/server/auth';

export default async function ReviewCanvasPage({ params }: { params: Promise<{ ticketId: string }> }) {
  await requireReviewer();
  const { ticketId } = await params;
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8" data-ticket-id={ticketId}>
      <h1 className="text-2xl font-bold">Review canvas</h1>
    </main>
  );
}
