import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { getApplicantTicket } from '@/server/tickets';
import { listResumes } from '@/server/resumes';
import { V2Form } from '@/components/V2Form';
import { Page, PageHeader } from '@/components/ui/Layout';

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
    <Page width="md">
      <PageHeader
        eyebrow="V2 Re-Review"
        title="Submit your revised draft"
        subtitle="Your original reviewer takes a second pass on the new version. It's covered by your V2 token, so there is no extra charge."
      />
      <div className="card p-5 sm:p-6">
        <V2Form parentId={id} resumes={resumes.map((r) => ({ id: r.id, label: r.label }))} />
      </div>
    </Page>
  );
}
