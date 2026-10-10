import { describe, it, expect } from 'vitest';
import { matchScore, slaScore, normalizeWeights, MATCH_THRESHOLD } from '@/lib/match-score';
describe('match score', () => {
  it('matches the spec example', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { backend: 80, devops: 20 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: null })).toBe(0.85);
  });
  it('full match with fast reviewer', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { backend: 100 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: 0 })).toBe(1);
  });
  it('no role overlap stays below threshold', () => {
    expect(matchScore({ ticketIndustryTagId: 'tech', roleWeights: { pm: 100 }, reviewerTagIds: ['tech', 'backend'], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: null })).toBeLessThan(MATCH_THRESHOLD);
  });
  it('sla score penalizes busy and slow reviewers', () => {
    expect(slaScore(3, 3, 2880)).toBe(0); expect(slaScore(0, 3, null)).toBe(0.75);
  });
  it('normalizes weights to 100', () => {
    expect(normalizeWeights({ a: 1, b: 1, c: 1 })).toEqual({ a: 34, b: 33, c: 33 });
    expect(normalizeWeights({ a: 80, b: 20 })).toEqual({ a: 80, b: 20 });
    expect(normalizeWeights({ a: 0, b: 0 })).toEqual({ a: 50, b: 50 });
  });
});
