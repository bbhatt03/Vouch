import 'server-only';
import { z } from 'zod';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { now as clockNow } from '@/lib/clock';
import { err, ok, type Result } from '@/lib/result';
import { quote, V2_CHILD_PAYOUT_CENTS, type Quote, type QuoteOptions } from '@/lib/pricing';
import { checkoutExpiresAt, deadlinesOnPayment, type TicketStatus } from '@/lib/sla';
import { maskPiiText } from '@/lib/redaction/text-mask';
import { normalizeWeights } from '@/lib/match-score';
import { getPayments } from '@/server/payments';
import { autoAssign } from '@/server/matching';
import { broadcastQueueChanged } from '@/server/realtime';
import { sendMail } from '@/server/mailer';

export const NewTicketSchema = z.object({
  resumeId: z.string().uuid(),
  mode: z.enum(['general', 'specialized']),
  companyId: z.string().uuid().nullable(),
  industryTagId: z.string().uuid().nullable(),
  roleWeights: z.record(z.string().uuid(), z.number().min(0).max(100)), // tagId → weight
  directReviewerId: z.string().uuid().nullable(),
  express: z.boolean(),
  coverLetterText: z.string().trim().max(5000).nullable(),
  v2Token: z.boolean(),
});
export type NewTicketInput = z.infer<typeof NewTicketSchema>;

export async function createDraftTicket(userId: string, input: NewTicketInput): Promise<Result<{ ticketId: string; quote: Quote }>> {
  const parsed = NewTicketSchema.safeParse(input);
  if (!parsed.success) return err('invalid_input', 'Some ticket details are invalid.');
  const v = parsed.data;
  const db = adminSupabase();

  const { data: resume } = await db.from('resumes').select('id').eq('id', v.resumeId).eq('owner_id', userId).maybeSingle();
  if (!resume) return err('resume_not_found', 'Resume not found.');

  let roleWeights: Record<string, number> = {};
  if (v.mode === 'specialized') {
    const ids = Object.keys(v.roleWeights);
    if (ids.length < 1 || ids.length > 3) return err('invalid_roles', 'Choose 1 to 3 target roles.');
    const { data: tags } = await db.from('tags').select('id').in('id', ids).eq('kind', 'role');
    if ((tags ?? []).length !== ids.length) return err('invalid_roles', 'Choose valid target roles.');
    roleWeights = normalizeWeights(v.roleWeights);
  }

  if (v.industryTagId) {
    const { data: industry } = await db.from('tags').select('id').eq('id', v.industryTagId).eq('kind', 'industry').maybeSingle();
    if (!industry) return err('invalid_industry', 'Choose a valid industry.');
  }

  if (v.directReviewerId) {
    const { data: rev } = await db
      .from('reviewer_profiles')
      .select('user_id,company_id,status')
      .eq('user_id', v.directReviewerId)
      .maybeSingle();
    if (!rev || rev.status !== 'active' || rev.user_id === userId || (v.companyId && rev.company_id !== v.companyId)) {
      return err('invalid_reviewer', 'That reviewer is not available.');
    }
  }

  // Reviewers must never see the applicant's contact details: mask again server-side, whatever the client sent.
  let coverLetterText: string | null = null;
  if (v.coverLetterText && v.coverLetterText.length > 0) {
    const { data: profile } = await db.from('profiles').select('full_name').eq('id', userId).maybeSingle();
    const masked = maskPiiText(v.coverLetterText, profile?.full_name ?? '').text.trim();
    coverLetterText = masked.length > 0 ? masked : null;
  }
  const q = quote({ direct: v.directReviewerId !== null, express: v.express, coverLetter: coverLetterText !== null, v2Token: v.v2Token });
  const { data, error } = await db
    .from('tickets')
    .insert({
      applicant_id: userId,
      resume_id: v.resumeId,
      mode: v.mode,
      company_id: v.companyId,
      industry_tag_id: v.industryTagId,
      role_weights: roleWeights,
      direct_reviewer_id: v.directReviewerId,
      express: v.express,
      cover_letter_text: coverLetterText,
      v2_token: v.v2Token,
      status: 'draft',
      price_cents: q.priceCents,
      platform_fee_cents: q.platformFeeCents,
      reviewer_payout_cents: q.reviewerPayoutCents,
      deferred_payout_cents: q.deferredPayoutCents,
    })
    .select('id')
    .single();
  if (error || !data) return err('db_error', 'Could not create the ticket.');
  return ok({ ticketId: data.id, quote: q });
}

/** Server-side quote recomputed from the options stored on the ticket (never from client input). */
export function quoteOptionsOf(t: { direct_reviewer_id: string | null; express: boolean; cover_letter_text: string | null; v2_token: boolean }): QuoteOptions {
  return { direct: t.direct_reviewer_id !== null, express: t.express, coverLetter: t.cover_letter_text !== null, v2Token: t.v2_token };
}

export async function startCheckout(userId: string, ticketId: string): Promise<Result<{ url: string }>> {
  const db = adminSupabase();
  const { data: t } = await db
    .from('tickets')
    .select('id,status,direct_reviewer_id,express,cover_letter_text,v2_token,created_at')
    .eq('id', ticketId)
    .eq('applicant_id', userId)
    .maybeSingle();
  if (!t) return err('not_found', 'Ticket not found.');
  if (t.status !== 'draft') return err('bad_state', 'This ticket is already being processed.');

  const q = quote(quoteOptionsOf(t));
  const base = env.appUrl();
  const session = await getPayments().createCheckout({
    ticketId,
    lineItems: q.lineItems,
    successUrl: `${base}/applicant/reviews/${ticketId}?paid=1`,
    cancelUrl: `${base}/applicant/reviews/new?cancelled=1`,
    expiresAt: checkoutExpiresAt(clockNow(), new Date(t.created_at)),
  });
  const { data: updated } = await db
    .from('tickets')
    .update({ status: 'pending_payment', stripe_checkout_session_id: session.sessionId })
    .eq('id', ticketId)
    .eq('status', 'draft')
    .select('id');
  if (!updated || updated.length === 0) return err('bad_state', 'This ticket is already being processed.');
  return ok({ url: session.url });
}

/** Replace a stale checkout: expire the old Stripe session first so it can never be paid later. */
export async function retryCheckout(userId: string, ticketId: string): Promise<Result<{ url: string }>> {
  const db = adminSupabase();
  const { data: t } = await db
    .from('tickets')
    .select('id,status,stripe_checkout_session_id')
    .eq('id', ticketId)
    .eq('applicant_id', userId)
    .maybeSingle();
  if (!t || t.status !== 'pending_payment') return err('bad_state', 'This ticket is not awaiting payment.');
  const oldSession = t.stripe_checkout_session_id;
  if (oldSession) {
    const exp = await getPayments().expireCheckout(oldSession);
    if (!exp.expired) return err('already_paid', 'This checkout was already paid — your review will appear shortly.');
  }
  let reset = db
    .from('tickets')
    .update({ status: 'draft', stripe_checkout_session_id: null })
    .eq('id', ticketId)
    .eq('applicant_id', userId)
    .eq('status', 'pending_payment');
  reset = oldSession ? reset.eq('stripe_checkout_session_id', oldSession) : reset.is('stripe_checkout_session_id', null);
  const { data: rows, error } = await reset.select('id');
  if (error) return err('db_error', 'Could not restart checkout.');
  if (!rows || rows.length === 0) return err('bad_state', 'This ticket is already being processed.');
  return startCheckout(userId, ticketId);
}

const CHECKOUT_COLUMNS = 'id,applicant_id,express,status,stripe_payment_intent_id';

/**
 * A paid session that cannot be applied to its ticket (superseded session, cancelled/refunded ticket,
 * unknown ticket) is refunded in full so the applicant is never charged for nothing.
 */
async function refundOrphanPayment(
  args: { sessionId: string; paymentIntentId: string; amountCents?: number },
  why: string,
): Promise<Result<{ ticketId: string; alreadyProcessed: boolean; orphanRefunded?: boolean }>> {
  if (!args.amountCents || args.amountCents <= 0) return err('orphan_amount_unknown', 'Orphan payment amount is unknown.');
  console.error(`orphan payment ${args.paymentIntentId} (session ${args.sessionId}): ${why}; refunding ${args.amountCents} cents`);
  try {
    await getPayments().refund({
      paymentIntentId: args.paymentIntentId,
      amountCents: args.amountCents,
      idempotencyKey: `refund:orphan:${args.paymentIntentId}`,
    });
  } catch (e) {
    console.error(`MANUAL ACTION: orphan refund failed for ${args.paymentIntentId}`, e);
    return err('orphan_refund_failed', 'Could not refund the orphan payment.');
  }
  return ok({ ticketId: '', alreadyProcessed: true, orphanRefunded: true });
}

export async function handleCheckoutCompleted(
  args: { sessionId: string; paymentIntentId: string; ticketId?: string; amountCents?: number },
  now: Date = clockNow(),
): Promise<Result<{ ticketId: string; alreadyProcessed: boolean; orphanRefunded?: boolean }>> {
  const db = adminSupabase();
  let { data: t } = await db.from('tickets').select(CHECKOUT_COLUMNS).eq('stripe_checkout_session_id', args.sessionId).maybeSingle();
  if (!t && args.ticketId) {
    // A session that was superseded by a retry still maps to its ticket via metadata.
    const { data: byId } = await db.from('tickets').select(CHECKOUT_COLUMNS).eq('id', args.ticketId).maybeSingle();
    if (!byId) return refundOrphanPayment(args, `ticket ${args.ticketId} does not exist`);
    if (byId.status === 'draft' || byId.status === 'pending_payment') {
      const { data: adopted } = await db
        .from('tickets')
        .update({ stripe_checkout_session_id: args.sessionId, status: 'pending_payment' })
        .eq('id', byId.id)
        .in('status', ['draft', 'pending_payment'])
        .select('id');
      if (adopted && adopted.length > 0) t = byId;
      else {
        // Lost a race: the ticket moved on while we were adopting. Re-read and fall through.
        const { data: again } = await db.from('tickets').select(CHECKOUT_COLUMNS).eq('id', byId.id).maybeSingle();
        t = again;
      }
    } else {
      t = byId;
    }
  }
  if (!t) return err('not_found', 'No ticket for that checkout session.');

  if (t.status !== 'draft' && t.status !== 'pending_payment') {
    // Same payment already applied (webhook replay) is a true duplicate; anything else is an orphan payment.
    if (t.stripe_payment_intent_id === args.paymentIntentId) return ok({ ticketId: t.id, alreadyProcessed: true });
    const r = await refundOrphanPayment(args, `ticket ${t.id} is ${t.status} with a different payment`);
    return r.ok ? ok({ ticketId: t.id, alreadyProcessed: true, orphanRefunded: true }) : r;
  }

  const dl = deadlinesOnPayment(now, t.express);
  const { data: updated, error } = await db
    .from('tickets')
    .update({
      status: 'queued',
      paid_at: now.toISOString(),
      stripe_payment_intent_id: args.paymentIntentId,
      hard_deadline: dl.hardDeadline.toISOString(),
      express_deadline: dl.expressDeadline?.toISOString() ?? null,
    })
    .eq('id', t.id)
    .eq('status', 'pending_payment')
    .select('id');
  if (error) return err('db_error', 'Could not record the payment.');
  if (!updated || updated.length === 0) {
    // Lost a race (replay or cancellation). Decide again from the committed state.
    const { data: now2 } = await db.from('tickets').select(CHECKOUT_COLUMNS).eq('id', t.id).maybeSingle();
    if (now2 && now2.stripe_payment_intent_id !== args.paymentIntentId && now2.status !== 'draft' && now2.status !== 'pending_payment') {
      const r = await refundOrphanPayment(args, `ticket ${t.id} became ${now2.status} before payment was applied`);
      return r.ok ? ok({ ticketId: t.id, alreadyProcessed: true, orphanRefunded: true }) : r;
    }
    return ok({ ticketId: t.id, alreadyProcessed: true });
  }

  // The ticket is already queued; a matching/realtime hiccup must not fail payment recording.
  try {
    await autoAssign(t.id, now);
    await broadcastQueueChanged();
  } catch (e) {
    console.error('post-payment matching failed', e);
  }

  try {
    const email = await getUserEmail(t.applicant_id);
    if (email) {
      const link = `${env.appUrl()}/applicant/reviews/${t.id}`;
      await sendMail({
        to: email,
        subject: 'Your CampusCue review is in the queue',
        text: `Payment received. A verified reviewer will pick up your resume soon. Track it here: ${link}`,
      });
    }
  } catch (e) {
    console.error('queued email failed', e);
  }
  return ok({ ticketId: t.id, alreadyProcessed: false });
}

export type ApplicantTicket = {
  id: string;
  status: TicketStatus;
  mode: 'general' | 'specialized';
  companyName: string | null;
  roleWeights: { label: string; weight: number }[];
  reviewerAlias: string | null;
  express: boolean;
  hardDeadline: string | null;
  expressDeadline: string | null;
  priceCents: number;
  refundedCents: number;
  refundPendingCents: number;
  createdAt: string;
  v2Token: boolean;
  v2TokenUsed: boolean;
  parentTicketId: string | null;
  resumeId: string;
};

type TicketRow = {
  id: string;
  status: TicketStatus;
  mode: 'general' | 'specialized';
  company_id: string | null;
  role_weights: unknown;
  reviewer_id: string | null;
  express: boolean;
  hard_deadline: string | null;
  express_deadline: string | null;
  price_cents: number;
  refunded_cents: number;
  refund_pending_cents: number;
  created_at: string;
  v2_token: boolean;
  v2_token_used: boolean;
  parent_ticket_id: string | null;
  resume_id: string;
};

async function toApplicantTickets(rows: TicketRow[]): Promise<ApplicantTicket[]> {
  if (rows.length === 0) return [];
  const db = adminSupabase();
  const companyIds = [...new Set(rows.map((r) => r.company_id).filter((x): x is string => !!x))];
  const reviewerIds = [...new Set(rows.map((r) => r.reviewer_id).filter((x): x is string => !!x))];
  const tagIds = [...new Set(rows.flatMap((r) => Object.keys((r.role_weights ?? {}) as Record<string, number>)))];
  const [companies, reviewers, tags] = await Promise.all([
    companyIds.length ? db.from('companies').select('id,name').in('id', companyIds) : Promise.resolve({ data: [] }),
    reviewerIds.length ? db.from('reviewer_profiles').select('user_id,alias').in('user_id', reviewerIds) : Promise.resolve({ data: [] }),
    tagIds.length ? db.from('tags').select('id,label').in('id', tagIds) : Promise.resolve({ data: [] }),
  ]);
  const companyName = new Map((companies.data ?? []).map((c) => [c.id, c.name]));
  const alias = new Map((reviewers.data ?? []).map((r) => [r.user_id, r.alias]));
  const label = new Map((tags.data ?? []).map((t) => [t.id, t.label]));
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    mode: r.mode,
    companyName: r.company_id ? (companyName.get(r.company_id) ?? null) : null,
    roleWeights: Object.entries((r.role_weights ?? {}) as Record<string, number>).map(([id, weight]) => ({
      label: label.get(id) ?? 'Unknown',
      weight: Number(weight),
    })),
    reviewerAlias: r.reviewer_id ? (alias.get(r.reviewer_id) ?? null) : null,
    express: r.express,
    hardDeadline: r.hard_deadline,
    expressDeadline: r.express_deadline,
    priceCents: r.price_cents,
    refundedCents: r.refunded_cents,
    refundPendingCents: r.refund_pending_cents,
    createdAt: r.created_at,
    v2Token: r.v2_token,
    v2TokenUsed: r.v2_token_used,
    parentTicketId: r.parent_ticket_id,
    resumeId: r.resume_id,
  }));
}

export async function listApplicantTickets(userId: string): Promise<ApplicantTicket[]> {
  const { data } = await adminSupabase().from('tickets').select('*').eq('applicant_id', userId).order('created_at', { ascending: false });
  return toApplicantTickets((data ?? []) as TicketRow[]);
}

export async function getApplicantTicket(userId: string, ticketId: string): Promise<ApplicantTicket | null> {
  const { data } = await adminSupabase().from('tickets').select('*').eq('id', ticketId).eq('applicant_id', userId).maybeSingle();
  if (!data) return null;
  return (await toApplicantTickets([data as TicketRow]))[0] ?? null;
}

export async function getUserEmail(userId: string): Promise<string | null> {
  const { data, error } = await adminSupabase().auth.admin.getUserById(userId);
  if (error) return null;
  return data.user?.email ?? null;
}

/** Free re-review of a completed ticket, locked to the same reviewer. Consumes the parent's V2 token exactly once. */
export async function createV2Ticket(
  userId: string,
  parentTicketId: string,
  resumeId: string,
  now: Date = clockNow(),
): Promise<Result<{ ticketId: string }>> {
  const db = adminSupabase();
  const { data: parent } = await db.from('tickets').select('*').eq('id', parentTicketId).eq('applicant_id', userId).maybeSingle();
  if (!parent) return err('not_found', 'Ticket not found.');
  if (parent.status !== 'completed' || !parent.v2_token || parent.v2_token_used || !parent.reviewer_id) {
    return err('not_eligible', 'This ticket is not eligible for a V2 re-review.');
  }
  const { data: resume } = await db.from('resumes').select('id').eq('id', resumeId).eq('owner_id', userId).maybeSingle();
  if (!resume) return err('resume_not_found', 'Resume not found.');

  // Claim the token first: only one concurrent caller can flip false → true.
  const { data: claimed, error: claimError } = await db
    .from('tickets')
    .update({ v2_token_used: true })
    .eq('id', parentTicketId)
    .eq('v2_token_used', false)
    .select('id');
  if (claimError) return err('db_error', 'Could not start the V2 re-review.');
  if (!claimed || claimed.length === 0) return err('not_eligible', 'This ticket is not eligible for a V2 re-review.');

  const dl = deadlinesOnPayment(now, false);
  const { data: child, error: insertError } = await db
    .from('tickets')
    .insert({
      applicant_id: userId,
      resume_id: resumeId,
      mode: parent.mode,
      company_id: parent.company_id,
      industry_tag_id: parent.industry_tag_id,
      role_weights: parent.role_weights,
      direct_reviewer_id: parent.reviewer_id,
      express: false,
      cover_letter_text: null,
      v2_token: false,
      status: 'queued',
      parent_ticket_id: parentTicketId,
      price_cents: 0,
      platform_fee_cents: 0,
      reviewer_payout_cents: V2_CHILD_PAYOUT_CENTS,
      paid_at: now.toISOString(),
      hard_deadline: dl.hardDeadline.toISOString(),
      express_deadline: null,
      stripe_payment_intent_id: parent.stripe_payment_intent_id,
    })
    .select('id')
    .single();
  if (insertError || !child) {
    const { error: revertError } = await db.from('tickets').update({ v2_token_used: false }).eq('id', parentTicketId);
    if (revertError) console.error('could not revert v2_token_used after failed child insert', parentTicketId, revertError);
    return err('db_error', 'Could not create the V2 re-review.');
  }

  try {
    await autoAssign(child.id, now);
    await broadcastQueueChanged();
  } catch (e) {
    console.error('V2 matching failed', e);
  }
  try {
    const email = await getUserEmail(parent.reviewer_id);
    if (email) {
      await sendMail({
        to: email,
        subject: 'A V2 revision is waiting for you',
        text: `An applicant you reviewed has submitted a revised draft. Open your queue: ${env.appUrl()}/reviewer`,
      });
    }
  } catch (e) {
    console.error('V2 email failed', e);
  }
  return ok({ ticketId: child.id });
}
