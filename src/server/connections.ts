import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { now as clockNow } from '@/lib/clock';
import { err, ok, type Result } from '@/lib/result';
import { sendMail } from '@/server/mailer';
import { getUserEmail } from '@/server/tickets';

export type ConnectionSummary = {
  id: string;
  ticketId: string;
  status: 'pending' | 'accepted' | 'declined';
  role: 'applicant' | 'reviewer';
  reviewerAlias: string;
  companyName: string;
  createdAt: string;
};

export async function listConnections(userId: string): Promise<ConnectionSummary[]> {
  const db = adminSupabase();
  const { data } = await db
    .from('connections')
    .select('id,ticket_id,status,applicant_id,reviewer_id,created_at')
    .or(`applicant_id.eq.${userId},reviewer_id.eq.${userId}`)
    .order('created_at', { ascending: false });
  const rows = data ?? [];
  if (rows.length === 0) return [];
  const reviewerIds = [...new Set(rows.map((r) => r.reviewer_id))];
  const { data: rps } = await db.from('reviewer_profiles').select('user_id,alias,companies(name)').in('user_id', reviewerIds);
  const byId = new Map((rps ?? []).map((r) => [r.user_id, r]));
  return rows.map((r) => {
    const rp = byId.get(r.reviewer_id);
    return {
      id: r.id,
      ticketId: r.ticket_id,
      status: r.status,
      role: r.applicant_id === userId ? 'applicant' : 'reviewer',
      reviewerAlias: rp?.alias ?? 'Reviewer',
      companyName: rp?.companies?.name ?? 'a company',
      createdAt: r.created_at,
    };
  });
}

export async function countPendingForApplicant(userId: string): Promise<number> {
  const { count } = await adminSupabase()
    .from('connections')
    .select('id', { count: 'exact', head: true })
    .eq('applicant_id', userId)
    .eq('status', 'pending');
  return count ?? 0;
}

export async function respondToConnection(
  userId: string,
  connectionId: string,
  accept: boolean,
  now: Date = clockNow(),
): Promise<Result<void>> {
  const db = adminSupabase();
  const { data: c } = await db.from('connections').select('id,applicant_id,reviewer_id,status').eq('id', connectionId).maybeSingle();
  if (!c) return err('not_found', 'Connection not found.');
  if (c.applicant_id !== userId) return err('forbidden', 'Only the applicant can respond to this request.');
  if (c.status !== 'pending') return err('bad_state', 'This request was already answered.');
  const { data: updated } = await db
    .from('connections')
    .update({ status: accept ? 'accepted' : 'declined', responded_at: now.toISOString() })
    .eq('id', connectionId)
    .eq('status', 'pending')
    .select('id');
  if (!updated || updated.length === 0) return err('bad_state', 'This request was already answered.');
  if (accept) {
    try {
      const email = await getUserEmail(c.reviewer_id);
      if (email) {
        await sendMail({
          to: email,
          subject: 'Your connection request was accepted',
          text: `Your connection request was accepted. Open the chat: ${env.appUrl()}/connections/${connectionId}`,
        });
      }
    } catch (e) {
      console.error('connection accepted email failed', e);
    }
  }
  return ok(undefined);
}

export async function getCounterpartIdentity(
  client: SupabaseClient,
  connectionId: string,
): Promise<{ fullName: string; email: string | null; companyName: string | null; studentDomain: string | null; role: 'applicant' | 'reviewer' } | null> {
  const { data, error } = await client.rpc('get_counterpart_identity', { p_connection: connectionId });
  if (error || !Array.isArray(data) || data.length === 0) return null;
  const r = data[0] as { full_name: string; email: string | null; company_name: string | null; student_domain: string | null; counterpart_role: string };
  return {
    fullName: r.full_name,
    email: r.email,
    companyName: r.company_name,
    studentDomain: r.student_domain,
    role: r.counterpart_role === 'reviewer' ? 'reviewer' : 'applicant',
  };
}

export async function sendMessage(client: SupabaseClient, userId: string, connectionId: string, body: string): Promise<Result<void>> {
  const text = body.trim();
  if (text.length < 1 || text.length > 2000) return err('invalid_message', 'Messages must be 1 to 2000 characters.');
  const { error } = await client.from('messages').insert({ connection_id: connectionId, sender_id: userId, body: text });
  if (error) return err('forbidden', 'You cannot send messages on this connection.');
  return ok(undefined);
}
