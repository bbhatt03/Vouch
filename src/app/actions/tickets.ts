'use server';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { createDraftTicket, createV2Ticket, startCheckout, retryCheckout as retryCheckoutServer, NewTicketSchema, type NewTicketInput } from '@/server/tickets';
import { listReviewerCards, type ReviewerCard } from '@/server/matching';
import { adminSupabase } from '@/lib/supabase/admin';
import { err, ok, type Result } from '@/lib/result';

export async function submitNewReview(input: NewTicketInput): Promise<Result<{ url: string }>> {
  const user = await requireUser();
  const parsed = NewTicketSchema.safeParse(input);
  if (!parsed.success) return err('invalid_input', 'Some ticket details are invalid.');
  const draft = await createDraftTicket(user.id, parsed.data);
  if (!draft.ok) return draft;
  return startCheckout(user.id, draft.data.ticketId);
}

/** Resume checkout for a draft or a stale pending_payment ticket (fresh checkout session). */
export async function retryCheckout(ticketId: string): Promise<Result<{ url: string }>> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(ticketId).success) return err('invalid_input', 'Invalid ticket.');
  const { data: t } = await adminSupabase().from('tickets').select('status').eq('id', ticketId).eq('applicant_id', user.id).maybeSingle();
  if (t?.status === 'draft') return startCheckout(user.id, ticketId);
  return retryCheckoutServer(user.id, ticketId);
}

export async function fetchReviewerCards(companyId: string | null): Promise<Result<ReviewerCard[]>> {
  await requireUser();
  if (companyId !== null && !z.string().uuid().safeParse(companyId).success) return err('invalid_input', 'Invalid company.');
  try {
    return ok(await listReviewerCards(companyId));
  } catch {
    return err('internal', 'Could not load reviewers.');
  }
}

export async function submitV2(parentTicketId: string, resumeId: string): Promise<Result<{ ticketId: string }>> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(parentTicketId).success || !z.string().uuid().safeParse(resumeId).success) {
    return err('invalid_input', 'Invalid request.');
  }
  return createV2Ticket(user.id, parentTicketId, resumeId);
}
