import { requireReviewer } from '@/server/auth';
import { DictationCheck } from '@/components/DictationCheck';
import { Page, PageHeader } from '@/components/ui/Layout';

export default async function DictationCheckPage() {
  await requireReviewer();
  return (
    <Page width="md">
      <PageHeader
        title="Dictation check"
        subtitle="Test your microphone and speech recognition before you claim a review. Nothing here is saved."
      />
      <div className="card p-5 sm:p-6">
        <DictationCheck />
      </div>
    </Page>
  );
}
