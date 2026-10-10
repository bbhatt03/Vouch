'use server';
import { requireReviewer } from '@/server/auth';
import { submitReview, type SubmitReviewInput } from '@/server/reviews';
import type { Result } from '@/lib/result';

export async function submitReviewAction(ticketId: string, input: SubmitReviewInput): Promise<Result<{ connectionId: string | null }>> {
  const { reviewer } = await requireReviewer();
  return submitReview(reviewer.user_id, ticketId, input);
}
