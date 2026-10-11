import { requireUser } from '@/server/auth';
import { listResumes } from '@/server/resumes';
import { createServerSupabase } from '@/lib/supabase/server';
import { NewReviewWizard } from '@/components/NewReviewWizard';

export default async function NewReviewPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const user = await requireUser();
  const { cancelled } = await searchParams;
  const supabase = await createServerSupabase();
  const [resumes, { data: companies }, { data: tags }, { data: profile }] = await Promise.all([
    listResumes(user.id),
    supabase.from('companies').select('id,name').order('name'),
    supabase.from('tags').select('id,slug,label,kind').order('label'),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ]);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <h1 className="mb-6 text-2xl font-bold">New Review</h1>
      <NewReviewWizard
        resumes={resumes.map((r) => ({ id: r.id, label: r.label }))}
        companies={companies ?? []}
        industries={(tags ?? []).filter((t) => t.kind === 'industry').map((t) => ({ id: t.id, label: t.label }))}
        roles={(tags ?? []).filter((t) => t.kind === 'role').map((t) => ({ id: t.id, slug: t.slug, label: t.label }))}
        cancelled={cancelled === '1'}
        fullName={profile?.full_name ?? ''}
      />
    </main>
  );
}
