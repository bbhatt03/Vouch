import { requireReviewer } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { TagPicker } from '@/components/TagPicker';

export default async function ReviewerTagsPage() {
  const { reviewer } = await requireReviewer();
  const supabase = await createServerSupabase();
  const [{ data: tags }, { data: mine }, { data: company }] = await Promise.all([
    supabase.from('tags').select('id,label,kind').order('label'),
    supabase.from('reviewer_tags').select('tag_id').eq('reviewer_id', reviewer.user_id),
    supabase.from('companies').select('name').eq('id', reviewer.company_id).maybeSingle(),
  ]);
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-8">
      <h1 className="mb-2 text-2xl font-bold">Your expertise tags</h1>
      <p className="mb-1 text-sm">
        Verified company: <span data-testid="reviewer-company" className="font-medium">{company?.name ?? 'Unknown'}</span>
      </p>
      <p className="mb-6 text-sm">
        Your alias: <span className="font-medium">{reviewer.alias}</span>
      </p>
      <TagPicker tags={tags ?? []} initial={(mine ?? []).map((m) => m.tag_id)} />
    </main>
  );
}
