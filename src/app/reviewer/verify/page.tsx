import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { VerifyEmailForm } from '@/components/VerifyEmailForm';
import { Page, PageHeader } from '@/components/ui/Layout';

export default async function VerifyWorkPage() {
  const user = await requireUser();
  const supabase = await createServerSupabase();
  const { data } = await supabase.from('reviewer_profiles').select('user_id').eq('user_id', user.id).maybeSingle();
  if (data) redirect('/reviewer');
  return (
    <Page width="md">
      <PageHeader
        eyebrow="Reviewer Mode"
        title="Verify your work email"
        subtitle="Reviewer Mode requires a verified company email. Applicants only ever see your company and a random alias, never your name or email."
      />
      <div className="card p-5 sm:p-7">
        <VerifyEmailForm purpose="work" />
      </div>
    </Page>
  );
}
