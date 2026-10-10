import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { getApplicantTicket } from '@/server/tickets';
import { listResumes } from '@/server/resumes';
import { V2Form } from '@/components/V2Form';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function V2Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const t = await getApplicantTicket(user.id, id);
  if (!t) notFound();
  if (t.status !== 'completed' || !t.v2Token || t.v2TokenUsed) redirect(`/applicant/reviews/${id}`);
  const resumes = await listResumes(user.id);
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold">Submit your revised draft</h1>
      <V2Form parentId={id} resumes={resumes.map((r) => ({ id: r.id, label: r.label }))} />
    </main>
  );
}
