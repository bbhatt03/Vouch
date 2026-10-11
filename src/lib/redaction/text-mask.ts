import { RULES, escapeRegex } from './pii-detect';

export const MASK_TOKEN = '[hidden]';

/**
 * Masks personal details in free text (cover letters, cold DMs) with the same rules the PDF
 * redaction uses: email, phone, LinkedIn, GitHub, URLs, street/city addresses and the applicant's name tokens.
 * Position-based header heuristics (headerOnly rules) do not apply to plain text.
 */
export function maskPiiText(text: string, fullName?: string): { text: string; count: number } {
  const nameRes = (fullName ?? '')
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map((t) => new RegExp(`\\b${escapeRegex(t)}\\b`, 'gi'));
  const res = [...RULES.filter((r) => !r.headerOnly).map((r) => new RegExp(r.re.source, r.re.flags)), ...nameRes];
  let out = text;
  let count = 0;
  for (const re of res) {
    out = out.replace(re, () => {
      count++;
      return MASK_TOKEN;
    });
  }
  return { text: out, count };
}
