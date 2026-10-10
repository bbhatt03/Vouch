import { describe, it, expect } from 'vitest';
import { safeNext } from '@/lib/safe-next';

describe('safeNext', () => {
  it('keeps same-origin paths with query', () => {
    expect(safeNext('/applicant?x=1')).toBe('/applicant?x=1');
    expect(safeNext('/reviewer/review/abc', '/x')).toBe('/reviewer/review/abc');
  });
  it.each(['//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', 'https://evil.com', 'javascript:alert(1)', '', 'evil.com', '/.//evil.com', '/..//evil.com', '/./\\/evil.com'])(
    'rejects %j',
    (input) => {
      expect(safeNext(input)).toBe('/applicant');
    },
  );
  it('rejects null/undefined and honors fallback', () => {
    expect(safeNext(null)).toBe('/applicant');
    expect(safeNext(undefined, '/home')).toBe('/home');
  });
  it('percent-encoded backslash stays a literal on-site path', () => {
    const out = safeNext('/%5Cevil.com');
    expect(out.startsWith('/')).toBe(true);
    expect(out.startsWith('//')).toBe(false);
  });
  it('never returns a protocol-relative result', () => {
    const inputs = ['/.//evil.com', '/..//evil.com', '/./%2F/evil.com', '//evil.com', '/\\evil.com', '/%5Cevil.com', '/a?//x'];
    for (const i of inputs) expect(safeNext(i).startsWith('//')).toBe(false);
  });
});
