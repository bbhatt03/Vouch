import type { PageInfo, RedactionBox, RedactionReason, TextItem } from './types';

export const PAD = 2;

export type Rule = { reason: RedactionReason; re: RegExp; headerOnly?: boolean };

/** Shared by the PDF detector and the cover-letter text masker, so both hide exactly the same things. */
export const RULES: Rule[] = [
  { reason: 'email', re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
  { reason: 'phone', re: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g },
  { reason: 'linkedin', re: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s|,;]*/gi },
  { reason: 'github', re: /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,;]*/gi },
  {
    reason: 'url',
    re: /\b(?:https?:\/\/|www\.)[^\s|,;]+|\b[a-z0-9-]+\.(?:dev|io|me|site|xyz|app|page|tech|codes)\b(?:\/[^\s|,;]*)?/gi,
  },
  {
    reason: 'address',
    re: /\b\d{1,6}\s+(?:[A-Za-z0-9.]+\s){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl|Terrace|Circle|Parkway|Pkwy)\b\.?(?:,?\s*(?:Apt|Unit|Suite|#)\s*\w+)?/gi,
  },
  { reason: 'address', re: /\b[A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+){0,3},\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/g },
  { reason: 'address', re: /\b[A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+){0,3},\s*[A-Z]{2}\b/g, headerOnly: true },
];

type Line = { page: number; y: number; items: TextItem[] };

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function groupLines(items: TextItem[]): Line[] {
  const sorted = [...items].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  let cur: Line | null = null;
  for (const it of sorted) {
    if (cur && cur.page === it.page && Math.abs(it.y - cur.y) < 2) cur.items.push(it);
    else {
      cur = { page: it.page, y: it.y, items: [it] };
      lines.push(cur);
    }
  }
  return lines;
}

function median(nums: number[]): number {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function area(b: RedactionBox): number {
  return b.w * b.h;
}

/** Fraction of `b` that is covered by `a`. */
function coveredFraction(a: RedactionBox, b: RedactionBox): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  return area(b) > 0 ? (w * h) / area(b) : 0;
}

export function detectPii(items: TextItem[], pages: PageInfo[], opts?: { fullName?: string }): RedactionBox[] {
  const pageInfo = new Map(pages.map(p => [p.page, p]));
  const raw: RedactionBox[] = [];

  const nameRules: Rule[] = (opts?.fullName ?? '')
    .split(/\s+/)
    .filter(t => t.length >= 2)
    .map(t => ({ reason: 'name' as const, re: new RegExp(`\\b${escapeRegex(t)}\\b`, 'gi') }));
  const rules = [...RULES, ...nameRules];

  const emit = (it: TextItem, reason: RedactionReason, from: number, to: number) => {
    const len = it.str.length || 1;
    raw.push({
      page: it.page,
      x: it.x + it.w * (from / len),
      w: it.w * ((to - from) / len),
      y: it.y - 0.25 * it.h,
      h: it.h * 1.3,
      reason,
    });
  };

  const perRule: RedactionBox[][] = rules.map(() => []);
  for (const line of groupLines(items)) {
    let text = '';
    const ranges: { it: TextItem; start: number; end: number }[] = [];
    for (const it of line.items) {
      if (text) text += ' ';
      ranges.push({ it, start: text.length, end: text.length + it.str.length });
      text += it.str;
    }
    const pg = pageInfo.get(line.page);
    rules.forEach((rule, ri) => {
      if (rule.headerOnly && !(line.page === 1 && pg && line.y >= 0.8 * pg.height)) return;
      const re = new RegExp(rule.re.source, rule.re.flags);
      for (const m of text.matchAll(re)) {
        if (!m[0]) continue;
        const ms = m.index;
        const me = ms + m[0].length;
        for (const r of ranges) {
          const ovStart = Math.max(ms, r.start);
          const ovEnd = Math.min(me, r.end);
          if (ovEnd > ovStart) {
            const before = raw.length;
            emit(r.it, rule.reason, ovStart - r.start, ovEnd - r.start);
            perRule[ri].push(...raw.splice(before));
          }
        }
      }
    });
  }
  raw.push(...perRule.flat());

  // Header heuristic: large first-page text is almost always the candidate's name.
  const p1 = pageInfo.get(1);
  if (p1) {
    const p1Items = items.filter(i => i.page === 1);
    const header = p1Items.filter(i => i.y + i.h >= 0.85 * p1.height);
    if (header.length) {
      const maxFs = Math.max(...header.map(i => i.fontSize));
      if (maxFs >= 1.3 * median(p1Items.map(i => i.fontSize))) {
        for (const it of header) if (it.fontSize === maxFs) emit(it, 'name', 0, it.str.length || 1);
      }
    }
  }

  const out: RedactionBox[] = [];
  for (const b of raw) {
    const pg = pageInfo.get(b.page);
    const x0 = Math.max(0, b.x - PAD);
    const y0 = Math.max(0, b.y - PAD);
    const x1 = pg ? Math.min(pg.width, b.x + b.w + PAD) : b.x + b.w + PAD;
    const y1 = pg ? Math.min(pg.height, b.y + b.h + PAD) : b.y + b.h + PAD;
    const box: RedactionBox = { page: b.page, x: x0, y: y0, w: x1 - x0, h: y1 - y0, reason: b.reason };
    if (box.w <= 0 || box.h <= 0) continue;
    if (out.some(o => o.page === box.page && coveredFraction(o, box) >= 0.9)) continue;
    out.push(box);
  }
  return out;
}
