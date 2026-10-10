import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { adminSupabase } from '@/lib/supabase/admin';
import { now as clockNow } from '@/lib/clock';
import { err, ok, type Result } from '@/lib/result';

export type QueueItem = {
  ticketId: string;
  mode: 'general' | 'specialized';
  companyName: string | null;
  industryLabel: string | null;
  roleWeights: { tagId: string; label: string; weight: number }[];
  express: boolean;
  hasCoverLetter: boolean;
  studentDomain: string | null;
  matchPercent: number;
  hardDeadline: string;
  expressDeadline: string | null;
  payoutCents: number;
  isDirect: boolean;
  isV2: boolean;
};

export async function getReviewerQueue(reviewerId: string): Promise<QueueItem[]> {
  const db = adminSupabase();
  const { data, error } = await db.rpc('reviewer_queue', { p_reviewer: reviewerId });
  if (error) throw new Error(`reviewer_queue failed: ${error.message}`);
  const rows = data ?? [];
  const tagIds = [...new Set(rows.flatMap((r) => Object.keys((r.role_weights ?? {}) as Record<string, number>)))];
  const labels = new Map<string, string>();
  if (tagIds.length) {
    const { data: tags } = await db.from('tags').select('id,label').in('id', tagIds);
    for (const t of tags ?? []) labels.set(t.id, t.label);
  }
  return rows.map((r) => ({
    ticketId: r.ticket_id,
    mode: r.mode,
    companyName: r.company_name ?? null,
    industryLabel: r.industry_label ?? null,
    roleWeights: Object.entries((r.role_weights ?? {}) as Record<string, number>).map(([tagId, weight]) => ({
      tagId,
      label: labels.get(tagId) ?? 'Unknown',
      weight: Number(weight),
    })),
    express: r.express,
    hasCoverLetter: r.has_cover_letter,
    studentDomain: r.student_domain ?? null,
    matchPercent: Math.round(Number(r.match_score) * 100),
    hardDeadline: r.hard_deadline,
    expressDeadline: r.express_deadline ?? null,
    payoutCents: r.payout_cents,
    isDirect: r.is_direct,
    isV2: r.is_v2,
  }));
}

export async function claimTicket(reviewerId: string, ticketId: string, now: Date = clockNow()): Promise<Result<void>> {
  const { data, error } = await adminSupabase().rpc('claim_ticket', {
    p_ticket: ticketId,
    p_reviewer: reviewerId,
    p_now: now.toISOString(),
  });
  if (error) return err('internal', 'Could not claim the ticket.');
  if (!data) return err('already_claimed', 'Ticket already claimed');
  return ok(undefined);
}

/** Assigns a queued ticket to the best auto-accepting reviewer. Returns that reviewer's id, or null. */
export async function autoAssign(ticketId: string, now: Date = clockNow()): Promise<string | null> {
  const db = adminSupabase();
  const { data: reviewerId, error } = await db.rpc('pick_auto_accept_reviewer', { p_ticket: ticketId });
  if (error || !reviewerId) return null;
  const claimed = await claimTicket(reviewerId, ticketId, now);
  return claimed.ok ? reviewerId : null;
}

export type ReviewerCard = {
  userId: string;
  alias: string;
  companyName: string;
  tags: string[];
  avgTurnaroundMinutes: number | null;
};

/** Uses auth.uid() inside SQL, so it must run with a user-scoped client (default: the request's server client). */
export async function listReviewerCards(companyId: string | null, client?: SupabaseClient): Promise<ReviewerCard[]> {
  const db = client ?? (await (await import('@/lib/supabase/server')).createServerSupabase());
  // p_company has a SQL default of null; the generated type marks it optional.
  const { data, error } = await db.rpc('list_reviewer_cards', companyId ? { p_company: companyId } : {});
  if (error) throw new Error(`list_reviewer_cards failed: ${error.message}`);
  return ((data ?? []) as {
    user_id: string;
    alias: string;
    company_name: string;
    tags: string[];
    avg_turnaround_minutes: number | null;
  }[]).map((r) => ({
    userId: r.user_id,
    alias: r.alias,
    companyName: r.company_name,
    tags: r.tags,
    avgTurnaroundMinutes: r.avg_turnaround_minutes ?? null,
  }));
}
