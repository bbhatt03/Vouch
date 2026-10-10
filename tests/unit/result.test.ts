import { describe, it, expect } from 'vitest';
import { ok, err } from '@/lib/result';
describe('result', () => {
  it('wraps data', () => expect(ok(1)).toEqual({ ok: true, data: 1 }));
  it('wraps errors', () => expect(err('x', 'y')).toEqual({ ok: false, error: { code: 'x', message: 'y' } }));
});
