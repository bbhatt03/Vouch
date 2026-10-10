export const MATCH_THRESHOLD = 0.5;

export type MatchInput = {
  ticketIndustryTagId: string | null;
  roleWeights: Record<string, number>;
  reviewerTagIds: string[];
  activeCount: number;
  maxSlots: number;
  avgTurnaroundMinutes: number | null;
};

const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);

export function slaScore(activeCount: number, maxSlots: number, avgTurnaroundMinutes: number | null): number {
  const load = maxSlots > 0 ? Math.min(activeCount / maxSlots, 1) : 1;
  const speed = avgTurnaroundMinutes == null ? 0.5 : clamp(1 - avgTurnaroundMinutes / 2880, 0, 1);
  return 0.5 * (1 - load) + 0.5 * speed;
}

export function matchScore(i: MatchInput): number {
  const tags = new Set(i.reviewerTagIds);
  const industry = i.ticketIndustryTagId !== null && tags.has(i.ticketIndustryTagId) ? 1 : 0;
  let role = 0;
  for (const [tag, weight] of Object.entries(i.roleWeights)) if (tags.has(tag)) role += weight / 100;
  const score = 0.3 * industry + 0.5 * role + 0.2 * slaScore(i.activeCount, i.maxSlots, i.avgTurnaroundMinutes);
  return Math.round(score * 1e4) / 1e4;
}

/** Non-negative integers summing to 100 (largest remainder, ties by key order); all-zero → equal split. */
export function normalizeWeights(w: Record<string, number>): Record<string, number> {
  const keys = Object.keys(w);
  if (keys.length === 0) return {};
  const vals = keys.map((k) => Math.max(0, w[k]));
  let sum = vals.reduce((a, b) => a + b, 0);
  const scaled = sum > 0 ? vals : vals.map(() => 1);
  if (sum <= 0) sum = keys.length;
  const base = scaled.map((v) => Math.floor((v * 100) / sum));
  const rem = scaled.map((v, idx) => (v * 100) / sum - base[idx]);
  let left = 100 - base.reduce((a, b) => a + b, 0);
  const order = keys.map((_, idx) => idx).sort((a, b) => rem[b] - rem[a] || a - b);
  for (const idx of order) {
    if (left <= 0) break;
    base[idx] += 1;
    left -= 1;
  }
  return Object.fromEntries(keys.map((k, idx) => [k, base[idx]]));
}
