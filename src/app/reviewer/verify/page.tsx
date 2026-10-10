import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { VerifyEmailForm } from '@/components/VerifyEmailForm';

export default async function VerifyWorkPage() {
  const user = await requireUser();
  const supabase = await createServerSupabase();
  const { data } = await supabase.from('reviewer_profiles').select('user_id').eq('user_id', user.id).maybeSingle();
  if (data) redirect('/reviewer');
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-8">
      <h1 className="mb-2 text-2xl font-bold">Verify your work email</h1>
      <p className="mb-6 text-sm">
        Reviewer Mode requires a verified company email. Applicants only ever see your company and a random alias, never your name or email.
      </p>
      <VerifyEmailForm purpose="work" />
    </main>
  );
}
