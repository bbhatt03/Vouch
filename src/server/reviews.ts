import 'server-only';
import { z } from 'zod';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { err, ok, type Result } from '@/lib/result';
import { EXPRESS_REFUND_CENTS } from '@/lib/pricing';
import { canSubmit, isExpressLate, type TicketStatus } from '@/lib/sla';
import { finalText, MAX_SEGMENT_CHARS, MAX_SEGMENTS, validateTranscript, type Segment } from '@/lib/dictation/transcript';
import { issueRefund } from '@/server/refunds';
import { payoutForTicket } from '@/server/payouts';
import { broadcastQueueChanged } from '@/server/realtime';
import { sendMail } from '@/server/mailer';
import { getUserEmail } from '@/server/tickets';

export const PinSchema = z.object({
  page: z.number().int().min(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  note: z.string().trim().min(1).max(500),
});
export const SegmentSchema = z.object({
  id: z.string(),
  source: z.enum(['speech', 'typed']),
  originalText: z.string().max(MAX_SEGMENT_CHARS),
  text: z.string().max(MAX_SEGMENT_CHARS),
  startedAt: z.number(),
  endedAt: z.number(),
});
export const SubmitReviewSchema = z.object({
  pins: z.array(PinSchema).min(3).max(50),
  segments: z.array(SegmentSchema).min(1).max(MAX_SEGMENTS),
  summary: z.string().trim().max(1000),
  highPotential: z.boolean(),
});
export type SubmitReviewInput = z.infer<typeof SubmitReviewSchema>;

/** Slack for clock skew / the gap between claiming and the first utterance. */
const TIMING_SLACK_MS = 60_000;

export async function submitReview(
  reviewerId: string,
  ticketId: string,
  input: SubmitReviewInput,
  now: Date = new Date(),
): Promise<Result<{ connectionId: string | null }>> {
  const parsed = SubmitReviewSchema.safeParse(input);
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === 'pins')) return err('invalid_pins', 'Drop at least 3 pin notes on the resume.');
    return err('invalid_input', 'Invalid review.');
  }
  const { pins, segments, summary, highPotential } = parsed.data;
  const check = validateTranscript(segments);
  if (!check.ok) return err('invalid_transcript', check.errors.join(' '));

  const db = adminSupabase();
  const { data: t } = await db
    .from('tickets')
    .select('id,status,reviewer_id,applicant_id,express,express_deadline,hard_deadline,claimed_at,paid_at,parent_ticket_id,stripe_payment_intent_id,reviewer_payout_cents,refunded_cents')
    .eq('id', ticketId)
    .maybeSingle();
  if (!t || t.reviewer_id !== reviewerId) return err('not_assigned', 'This review is not assigned to you.');
  if (t.status === 'completed' || t.status === 'submitted') return err('already_submitted', 'This review was already submitted.');
  if (!canSubmit({ status: t.status, hardDeadline: t.hard_deadline ? new Date(t.hard_deadline) : null }, now)) {
    return err('too_late', 'The deadline for this review has passed.');
  }
  // The dictation can't have taken longer than the time since the reviewer claimed the ticket.
  const claimedAt = t.claimed_at ? new Date(t.claimed_at).getTime() : now.getTime();
  if (check.stats.speechSpanMs > now.getTime() - claimedAt + TIMING_SLACK_MS) {
    return err('invalid_transcript', "Dictation timing doesn't match your review session.");
  }

  const { data: moved } = await db
    .from('tickets')
    .update({ status: 'submitted', submitted_at: now.toISOString() })
    .eq('id', ticketId)
    .eq('reviewer_id', reviewerId)
    .eq('status', 'claimed')
    .select('id');
  if (!moved?.length) return err('too_late', 'This review can no longer be submitted.');

  // Rolling back is only safe before any money moves; this is the single rollback point.
  const rollback = async () => {
    const steps = [
      db.from('review_pins').delete().eq('ticket_id', ticketId),
      db.from('review_transcripts').delete().eq('ticket_id', ticketId),
      db.from('reviews').delete().eq('ticket_id', ticketId),
    ];
    for (const r of await Promise.all(steps)) if (r.error) console.error('submitReview rollback cleanup failed', ticketId, r.error.message);
    const back = await db.from('tickets').update({ status: 'claimed', submitted_at: null }).eq('id', ticketId).eq('status', 'submitted');
    if (back.error) console.error('MANUAL ACTION: submitReview rollback could not restore claimed status for ticket', ticketId, back.error.message);
  };

  const late = isExpressLate({ express: t.express, expressDeadline: t.express_deadline ? new Date(t.express_deadline) : null }, now);
  try {
    const p = await db.from('review_pins').insert(pins.map((x) => ({ ticket_id: ticketId, page: x.page, x: x.x, y: x.y, note: x.note })));
    if (p.error) throw new Error(p.error.message);
    const tr = await db.from('review_transcripts').insert({
      ticket_id: ticketId,
      segments: segments as unknown as never,
      speech_word_count: check.stats.speechWords,
      typed_word_count: check.stats.typedWords,
      speech_duration_ms: Math.round(check.stats.speechDurationMs),
      final_text: finalText(segments),
    });
    if (tr.error) throw new Error(tr.error.message);
    const rv = await db.from('reviews').insert({ ticket_id: ticketId, summary, high_potential: highPotential, submitted_at: now.toISOString() });
    if (rv.error) throw new Error(rv.error.message);

    if (late) {
      // Record the refund in the DB first, so it can never be lost or double-applied.
      const u = await db
        .from('tickets')
        .update({ refunded_cents: t.refunded_cents + EXPRESS_REFUND_CENTS, reviewer_payout_cents: t.reviewer_payout_cents - EXPRESS_REFUND_CENTS })
        .eq('id', ticketId)
        .eq('status', 'submitted')
        .eq('refunded_cents', t.refunded_cents)
        .select('id');
      if (u.error || !u.data?.length) throw new Error(u.error?.message ?? 'express refund bookkeeping update matched no row');
    }
  } catch (e) {
    console.error('submitReview failed', ticketId, e);
    await rollback();
    return err('internal', 'Could not submit the review. Please try again.');
  }

  // Past this point money may move: never roll back.
  if (late) {
    let paymentIntentId = t.stripe_payment_intent_id;
    if (!paymentIntentId && t.parent_ticket_id) {
      const { data: parent } = await db.from('tickets').select('stripe_payment_intent_id').eq('id', t.parent_ticket_id).maybeSingle();
      paymentIntentId = parent?.stripe_payment_intent_id ?? null;
    }
    // A failure is persisted (refund_pending_cents) and retried by the SLA worker's reconcile stage.
    await issueRefund(ticketId, { paymentIntentId, amountCents: EXPRESS_REFUND_CENTS, idempotencyKey: `refund:express:${ticketId}` });
  }

  // Turnaround stat (best effort).
  if (t.paid_at) {
    const m = Math.max(0, Math.round((now.getTime() - new Date(t.paid_at).getTime()) / 60_000));
    const { data: rp } = await db.from('reviewer_profiles').select('avg_turnaround_minutes').eq('user_id', reviewerId).single();
    const old = rp?.avg_turnaround_minutes ?? null;
    await db.from('reviewer_profiles').update({ avg_turnaround_minutes: Math.round(old == null ? m : 0.75 * old + 0.25 * m) }).eq('user_id', reviewerId);
  }

  let completedErr: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const c = await db.from('tickets').update({ status: 'completed' }).eq('id', ticketId).eq('status', 'submitted').select('id');
    completedErr = c.error?.message ?? (c.data?.length ? null : 'completed update matched no row');
    if (completedErr && !c.error) {
      // The SLA reconcile stage may have finalized it first; that is success.
      const { data: cur } = await db.from('tickets').select('status').eq('id', ticketId).maybeSingle();
      if (cur?.status === 'completed') completedErr = null;
    }
    if (!completedErr) break;
  }
  if (completedErr) {
    console.error('MANUAL ACTION: review saved but ticket could not be marked completed', ticketId, completedErr);
    return err('internal', 'Your review was saved but could not be finalized. Please contact support.');
  }
  try {
    const paid = await payoutForTicket(ticketId);
    if (!paid.ok) console.error('payout after submit failed', ticketId, paid.error);
  } catch (e) {
    console.error('payout after submit threw', ticketId, e);
  }

  let connectionId: string | null = null;
  if (highPotential) {
    const { data: c, error: cErr } = await db
      .from('connections')
      .insert({ ticket_id: ticketId, applicant_id: t.applicant_id, reviewer_id: reviewerId })
      .select('id')
      .single();
    if (cErr) console.error('connection insert failed', ticketId, cErr.message);
    connectionId = c?.id ?? null;
  }

  try {
    const to = await getUserEmail(t.applicant_id);
    if (to) {
      if (connectionId) {
        await sendMail({
          to,
          subject: 'A reviewer wants to connect with you',
          text: `A reviewer flagged you as a high-potential candidate and would like to connect.\n\nRespond here: ${env.appUrl()}/connections`,
        });
      }
      await sendMail({
        to,
        subject: 'Your CampusCue review is ready',
        text: `Your resume review is ready.\n\nView it: ${env.appUrl()}/applicant/reviews/${ticketId}`,
      });
    }
  } catch (e) {
    console.error('review emails failed', e);
  }
  try {
    await broadcastQueueChanged();
  } catch (e) {
    console.error('broadcast failed', e);
  }
  return ok({ connectionId });
}

export type ReviewerTicketView = {
  id: string;
  mode: 'general' | 'specialized';
  companyName: string | null;
  industryLabel: string | null;
  roleWeights: { label: string; weight: number }[];
  express: boolean;
  expressDeadline: string | null;
  hardDeadline: string;
  claimExpiresAt: string | null;
  coverLetterText: string | null;
  studentDomain: string | null;
  resumeId: string;
  status: TicketStatus;
  isV2: boolean;
};

export async function getReviewerTicket(reviewerId: string, ticketId: string): Promise<ReviewerTicketView | null> {
  const db = adminSupabase();
  const { data: t } = await db.from('tickets').select('*').eq('id', ticketId).eq('reviewer_id', reviewerId).maybeSingle();
  if (!t) return null;
  const weights = (t.role_weights ?? {}) as Record<string, number>;
  const tagIds = [...Object.keys(weights), ...(t.industry_tag_id ? [t.industry_tag_id] : [])];
  const [company, tags, applicant] = await Promise.all([
    t.company_id ? db.from('companies').select('name').eq('id', t.company_id).maybeSingle() : Promise.resolve({ data: null }),
    tagIds.length ? db.from('tags').select('id,label').in('id', tagIds) : Promise.resolve({ data: [] as { id: string; label: string }[] }),
    db.from('profiles').select('student_domain,student_verified_at').eq('id', t.applicant_id).maybeSingle(),
  ]);
  const label = new Map((tags.data ?? []).map((x) => [x.id, x.label]));
  return {
    id: t.id,
    mode: t.mode,
    companyName: company.data?.name ?? null,
    industryLabel: t.industry_tag_id ? (label.get(t.industry_tag_id) ?? null) : null,
    roleWeights: Object.entries(weights).map(([id, w]) => ({ label: label.get(id) ?? 'Unknown', weight: Number(w) })),
    express: t.express,
    expressDeadline: t.express_deadline,
    hardDeadline: t.hard_deadline ?? new Date(0).toISOString(),
    claimExpiresAt: t.claim_expires_at,
    coverLetterText: t.cover_letter_text,
    studentDomain: applicant.data?.student_verified_at ? (applicant.data.student_domain ?? null) : null,
    resumeId: t.resume_id,
    status: t.status,
    isV2: !!t.parent_ticket_id,
  };
}

export type ReviewResult = {
  pins: { id: string; page: number; x: number; y: number; note: string }[];
  segments: Segment[];
  finalText: string;
  summary: string;
  highPotential: boolean;
  submittedAt: string;
  speechWordCount: number;
  typedWordCount: number;
};

export async function getReviewResult(userId: string, ticketId: string): Promise<ReviewResult | null> {
  const db = adminSupabase();
  const { data: t } = await db.from('tickets').select('applicant_id,reviewer_id').eq('id', ticketId).maybeSingle();
  if (!t || (t.applicant_id !== userId && t.reviewer_id !== userId)) return null;
  const [pins, tr, rv] = await Promise.all([
    db.from('review_pins').select('id,page,x,y,note').eq('ticket_id', ticketId).order('id'),
    db.from('review_transcripts').select('*').eq('ticket_id', ticketId).maybeSingle(),
    db.from('reviews').select('*').eq('ticket_id', ticketId).maybeSingle(),
  ]);
  if (!tr.data || !rv.data) return null;
  return {
    pins: (pins.data ?? []).map((p) => ({ id: p.id, page: p.page, x: Number(p.x), y: Number(p.y), note: p.note })),
    segments: tr.data.segments as unknown as Segment[],
    finalText: tr.data.final_text,
    summary: rv.data.summary,
    highPotential: rv.data.high_potential,
    submittedAt: rv.data.submitted_at,
    speechWordCount: tr.data.speech_word_count,
    typedWordCount: tr.data.typed_word_count,
  };
}
