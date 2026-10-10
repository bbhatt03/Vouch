'use server';
import { redirect } from 'next/navigation';
import { requireReviewer } from '@/server/auth';
import { claimTicket, getReviewerQueue, type QueueItem } from '@/server/matching';
import { setReviewerSettings } from '@/server/reviewer';
import { err, type Result } from '@/lib/result';

export async function claimAction(ticketId: string): Promise<Result<void>> {
  const { reviewer } = await requireReviewer();
  if (typeof ticketId !== 'string' || !ticketId) return err('invalid', 'Invalid ticket.');
  const r = await claimTicket(reviewer.user_id, ticketId);
  if (!r.ok) return r;
  redirect('/reviewer/review/' + ticketId);
}

export async function refreshQueue(): Promise<QueueItem[]> {
  const { reviewer } = await requireReviewer();
  return getReviewerQueue(reviewer.user_id);
}

export async function updateReviewerSettings(s: {
  autoAccept?: boolean;
  status?: 'active' | 'vacation';
}): Promise<Result<null>> {
  return setReviewerSettings(s);
}
