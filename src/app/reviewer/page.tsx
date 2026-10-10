import { redirect } from 'next/navigation';
import { requireReviewer } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function ReviewerDashboard() {
  const { reviewer } = await requireReviewer();
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from('reviewer_tags')
    .select('tag_id, tags!inner(kind)')
    .eq('reviewer_id', reviewer.user_id)
    .eq('tags.kind', 'role')
    .limit(1);
  if (!data || data.length === 0) redirect('/reviewer/tags');
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <h1 className="text-2xl font-bold">Reviewer Dashboard</h1>
    </main>
  );
}
