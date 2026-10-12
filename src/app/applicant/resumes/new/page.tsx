import { requireUser } from '@/server/auth';
import { RedactionStudio } from '@/components/RedactionStudio';
import { Page, PageHeader } from '@/components/ui/Layout';

export default async function NewResumePage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { profile } = await requireUser();
  const { returnTo } = await searchParams;
  const safe = returnTo && returnTo.startsWith('/applicant/') && !returnTo.startsWith('//') ? returnTo : undefined;
  return (
    <Page width="studio">
      <PageHeader
        eyebrow="Step 1 · Upload"
        title="Redaction Studio"
        subtitle="We detect your name, contact details and links automatically. Check the boxes, add any you need, then upload the blacked-out copy."
      />
      <RedactionStudio fullName={profile.full_name ?? ''} returnTo={safe} />
    </Page>
  );
}
