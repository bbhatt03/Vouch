import { requireUser } from '@/server/auth';
import { RedactionStudio } from '@/components/RedactionStudio';

export default async function NewResumePage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { profile } = await requireUser();
  const { returnTo } = await searchParams;
  const safe = returnTo && returnTo.startsWith('/applicant/') && !returnTo.startsWith('//') ? returnTo : undefined;
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold">Redaction Studio</h1>
      <RedactionStudio fullName={profile.full_name ?? ''} returnTo={safe} />
    </main>
  );
}
