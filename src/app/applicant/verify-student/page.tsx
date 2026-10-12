import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { VerifyEmailForm } from '@/components/VerifyEmailForm';
import { Page, PageHeader } from '@/components/ui/Layout';

export default async function VerifyStudentPage() {
  const { profile } = await requireUser();
  if (profile.student_verified_at) redirect('/applicant?verified=student');
  return (
    <Page width="md">
      <PageHeader eyebrow="Verified Student" title="Verify your student email" subtitle="Verify a .edu address to get the Verified Student badge on your reviews." />
      <div className="card p-5 sm:p-7">
        <VerifyEmailForm purpose="student" />
      </div>
    </Page>
  );
}
