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

export type ReviewerDashboard = {
  alias: string;
  companyName: string;
  tags: { id: string; label: string; kind: 'industry' | 'role' }[];
  status: 'active' | 'vacation';
  autoAccept: boolean;
  maxSlots: number;
  activeTickets: { id: string; hardDeadline: string | null; claimExpiresAt: string | null; mode: 'general' | 'specialized' }[];
  monthEarningsCents: number;
  payoutsEnabled: boolean;
};

export async function getReviewerDashboard(reviewerId: string): Promise<ReviewerDashboard> {
  const db = adminSupabase();
  const nowD = new Date();
  const monthStart = new Date(Date.UTC(nowD.getUTCFullYear(), nowD.getUTCMonth(), 1)).toISOString();
  const nextMonth = new Date(Date.UTC(nowD.getUTCFullYear(), nowD.getUTCMonth() + 1, 1)).toISOString();
  const [{ data: rp, error }, { data: rt }, { data: active }, { data: done }] = await Promise.all([
    db.from('reviewer_profiles').select('*, companies(name)').eq('user_id', reviewerId).single(),
    db.from('reviewer_tags').select('tags(id,label,kind)').eq('reviewer_id', reviewerId),
    db
      .from('tickets')
      .select('id,hard_deadline,claim_expires_at,mode')
      .eq('reviewer_id', reviewerId)
      .eq('status', 'claimed')
      .order('claimed_at'),
    db
      .from('tickets')
      .select('reviewer_payout_cents')
      .eq('reviewer_id', reviewerId)
      .eq('status', 'completed')
      .gte('submitted_at', monthStart)
      .lt('submitted_at', nextMonth),
  ]);
  if (error || !rp) throw new Error('Reviewer profile not found');
  const company = rp.companies as unknown as { name: string } | null;
  const tags = (rt ?? [])
    .map((r) => r.tags as unknown as { id: string; label: string; kind: 'industry' | 'role' } | null)
    .filter((t): t is { id: string; label: string; kind: 'industry' | 'role' } => t !== null)
    .sort((a, b) => a.label.localeCompare(b.label));
  return {
    alias: rp.alias,
    companyName: company?.name ?? 'Unknown',
    tags,
    status: rp.status,
    autoAccept: rp.auto_accept,
    maxSlots: rp.max_slots,
    activeTickets: (active ?? []).map((t) => ({
      id: t.id,
      hardDeadline: t.hard_deadline,
      claimExpiresAt: t.claim_expires_at,
      mode: t.mode,
    })),
    monthEarningsCents: (done ?? []).reduce((s, t) => s + t.reviewer_payout_cents, 0),
    payoutsEnabled: rp.payouts_enabled,
  };
}
