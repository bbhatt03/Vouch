import { describe, it, expect } from 'vitest';
import { detectPii } from '@/lib/redaction/pii-detect';
import type { TextItem, PageInfo } from '@/lib/redaction/types';

const page: PageInfo = { page: 1, width: 612, height: 792 };
const item = (str: string, x: number, y: number, fontSize = 10, p = 1): TextItem =>
  ({ page: p, str, x, y, w: str.length * fontSize * 0.5, h: fontSize, fontSize });
const reasons = (boxes: { reason: string }[]) => boxes.map(b => b.reason).sort();

describe('detectPii', () => {
  it('finds email, phone, linkedin, github in a contact line', () => {
    const items = [item('jordan.rivera@stateu.edu | (555) 123-4567 | linkedin.com/in/jordanr | github.com/jr', 72, 700)];
    expect(reasons(detectPii(items, [page]))).toEqual(['email', 'github', 'linkedin', 'phone']);
  });
  it('boxes only the matching slice of an item', () => {
    const it1 = item('Email: a@b.com', 100, 600);
    const [box] = detectPii([it1], [page]);
    expect(box.x).toBeGreaterThan(100 + it1.w * (7 / 14) - 3);
    expect(box.w).toBeLessThan(it1.w * (7 / 14) + 5);
  });
  it('finds addresses split across items on one line', () => {
    const items = [item('123 Maple', 72, 650), item('Street, Springfield, IL 62704', 130, 650)];
    const r = detectPii(items, [page]);
    expect(r.filter(b => b.reason === 'address').length).toBeGreaterThanOrEqual(2);
  });
  it('redacts the profile name anywhere, case-insensitive', () => {
    const items = [item('Led a team with JORDAN on data pipelines', 72, 400)];
    expect(reasons(detectPii(items, [page], { fullName: 'Jordan Rivera' }))).toEqual(['name']);
  });
  it('redacts the large header line even without a profile name', () => {
    const items = [item('Casey Q. Morgan', 72, 740, 22), item('Experience', 72, 600, 12), item('Built APIs', 72, 580, 10), item('Shipped things', 72, 560, 10)];
    expect(detectPii(items, [page]).some(b => b.reason === 'name')).toBe(true);
  });
  it('does not flag ordinary resume content', () => {
    const items = [item('Software Engineer Intern, Capital One — Summer 2025', 72, 500), item('Improved latency by 35% across 12 services', 72, 480), item('Python, Go, PostgreSQL, Kubernetes', 72, 460)];
    expect(detectPii(items, [page])).toEqual([]);
  });
  it('flags city/state only in the page-1 header', () => {
    expect(detectPii([item('Austin, TX', 72, 720)], [page]).map(b => b.reason)).toEqual(['address']);
    expect(detectPii([item('Austin, TX', 72, 300)], [page])).toEqual([]);
  });
  it('pads and clamps boxes to the page', () => {
    const [b] = detectPii([item('x@y.io', 0, 1)], [page]);
    expect(b.x).toBe(0); expect(b.y).toBe(0);
  });
  it('keeps a larger box that contains an earlier smaller one', () => {
    const header = item('Casey Morgan casey@x.edu', 72, 740, 22);
    const items = [header, item('Built APIs', 72, 580, 10), item('Shipped things', 72, 560, 10)];
    const r = detectPii(items, [page]);
    expect(reasons(r)).toEqual(['email', 'name']);
    const name = r.find(b => b.reason === 'name')!;
    expect(name.x).toBeLessThanOrEqual(header.x);
    expect(name.x + name.w).toBeGreaterThanOrEqual(header.x + header.w);
  });
  it('collapses identical boxes from different rules, keeping the first rule', () => {
    const r = detectPii([item('www.linkedin.com/in/jordanr', 72, 500)], [page]);
    expect(r.map(b => b.reason)).toEqual(['linkedin']);
  });
  it('drops a smaller box inside a kept larger box', () => {
    expect(reasons(detectPii([item('x@y.io', 72, 500)], [page]))).toEqual(['email']);
  });
  it('escapes regex metacharacters in the profile name', () => {
    expect(() => detectPii([item('C++ (Dev) work', 72, 500)], [page], { fullName: 'C++ (Dev)' })).not.toThrow();
  });
  it('finds the profile name on page 2', () => {
    const pages: PageInfo[] = [page, { page: 2, width: 612, height: 792 }];
    const r = detectPii([item('Worked with Jordan', 72, 400, 10, 2)], pages, { fullName: 'Jordan Rivera' });
    expect(r.map(b => [b.page, b.reason])).toEqual([[2, 'name']]);
  });
});
