import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { err, ok, type Result } from '@/lib/result';
import { requireReviewer } from './auth';

export async function setReviewerTags(tagIds: string[]): Promise<Result<{ count: number }>> {
  const { reviewer } = await requireReviewer();
  const ids = [...new Set(tagIds)];
  const db = adminSupabase();
  const { data: tags } = ids.length ? await db.from('tags').select('id,kind').in('id', ids) : { data: [] };
  if (!tags || tags.length !== ids.length) return err('invalid_tag', 'One or more tags do not exist.');
  if (!tags.some((t) => t.kind === 'role')) return err('no_role_tag', 'Pick at least one role tag');
  const { error: delErr } = await db.from('reviewer_tags').delete().eq('reviewer_id', reviewer.user_id);
  if (delErr) return err('internal', 'Could not save tags.');
  const { error } = await db.from('reviewer_tags').insert(ids.map((tag_id) => ({ reviewer_id: reviewer.user_id, tag_id })));
  if (error) return err('internal', 'Could not save tags.');
  return ok({ count: ids.length });
}

export async function setReviewerSettings(s: { autoAccept?: boolean; status?: 'active' | 'vacation' }): Promise<Result<null>> {
  const { reviewer } = await requireReviewer();
  const patch: { auto_accept?: boolean; status?: 'active' | 'vacation' } = {};
  if (s.autoAccept !== undefined) {
    if (typeof s.autoAccept !== 'boolean') return err('invalid', 'Invalid setting.');
    patch.auto_accept = s.autoAccept;
  }
  if (s.status !== undefined) {
    if (s.status !== 'active' && s.status !== 'vacation') return err('invalid', 'Invalid setting.');
    patch.status = s.status;
  }
  if (Object.keys(patch).length === 0) return ok(null);
  const { error } = await adminSupabase().from('reviewer_profiles').update(patch).eq('user_id', reviewer.user_id);
  if (error) return err('internal', 'Could not save settings.');
  return ok(null);
}
