import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { VerifyEmailForm } from '@/components/VerifyEmailForm';

export default async function VerifyStudentPage() {
  const { profile } = await requireUser();
  if (profile.student_verified_at) redirect('/applicant?verified=student');
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-8">
      <h1 className="mb-2 text-2xl font-bold">Verify your student email</h1>
      <p className="mb-6 text-sm">Verify a .edu address to get the Verified Student badge on your reviews.</p>
      <VerifyEmailForm purpose="student" />
    </main>
  );
}
