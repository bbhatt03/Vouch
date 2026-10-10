import Link from 'next/link';
import { requireUser } from '@/server/auth';

export default async function ApplicantDashboard() {
  const { profile } = await requireUser();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <h1 className="text-2xl font-bold">Applicant Dashboard</h1>
      {!profile.student_verified_at && (
        <p className="mt-4 text-sm">
          <Link href="/applicant/verify-student" className="underline">
            Get Verified Student badge
          </Link>
        </p>
      )}
    </main>
  );
}
