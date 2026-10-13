'use server';
import { setReviewerTags } from '@/server/reviewer';
import type { Result } from '@/lib/result';

export async function saveReviewerTagsAction(tagIds: string[]): Promise<Result<{ count: number }>> {
  return setReviewerTags(Array.isArray(tagIds) ? tagIds.map(String) : []);
}
