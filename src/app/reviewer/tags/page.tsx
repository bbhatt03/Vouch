import { requireReviewer } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { TagPicker } from '@/components/TagPicker';
import { Icon } from '@/components/ui/Icon';
import { Page, PageHeader } from '@/components/ui/Layout';

export default async function ReviewerTagsPage() {
  const { reviewer } = await requireReviewer();
  const supabase = await createServerSupabase();
  const [{ data: tags }, { data: mine }, { data: company }] = await Promise.all([
    supabase.from('tags').select('id,label,kind').order('label'),
    supabase.from('reviewer_tags').select('tag_id').eq('reviewer_id', reviewer.user_id),
    supabase.from('companies').select('name').eq('id', reviewer.company_id).maybeSingle(),
  ]);
  return (
    <Page width="md">
      <PageHeader title="Your expertise tags" subtitle="Tags decide which tickets reach your queue. Your company is verified; your expertise is self-declared." />
      <div className="list-group">
        <p className="flex items-center gap-3 px-5 py-3.5 text-subhead">
          <Icon name="building" size={18} className="text-label-2" />
          <span className="text-label-2">Verified company</span>
          <span data-testid="reviewer-company" className="ml-auto inline-flex items-center gap-1.5 font-medium text-label">
            {company?.name ?? 'Unknown'}
            <Icon name="checkCircle" size={16} className="text-success" />
          </span>
        </p>
        <p className="flex items-center gap-3 px-5 py-3.5 text-subhead">
          <Icon name="person" size={18} className="text-label-2" />
          <span className="text-label-2">Your alias</span>
          <span className="ml-auto font-medium text-label">{reviewer.alias}</span>
        </p>
      </div>
      <TagPicker tags={tags ?? []} initial={(mine ?? []).map((m) => m.tag_id)} />
    </Page>
  );
}
