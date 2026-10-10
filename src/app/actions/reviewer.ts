'use server';
import { setReviewerSettings, setReviewerTags } from '@/server/reviewer';
import type { Result } from '@/lib/result';

export async function saveReviewerTagsAction(tagIds: string[]): Promise<Result<{ count: number }>> {
  return setReviewerTags(Array.isArray(tagIds) ? tagIds.map(String) : []);
}

export async function saveReviewerSettingsAction(s: {
  autoAccept?: boolean;
  status?: 'active' | 'vacation';
}): Promise<Result<null>> {
  return setReviewerSettings(s);
}
