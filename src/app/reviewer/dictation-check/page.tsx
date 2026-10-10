import { requireReviewer } from '@/server/auth';
import { DictationCheck } from '@/components/DictationCheck';

export default async function DictationCheckPage() {
  await requireReviewer();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-8">
      <h1 className="text-2xl font-bold">Dictation check</h1>
      <p className="text-sm">Test your microphone and speech recognition before you claim a review. Nothing here is saved.</p>
      <DictationCheck />
    </main>
  );
}
