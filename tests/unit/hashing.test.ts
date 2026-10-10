import { describe, it, expect, beforeEach } from 'vitest';
import { hashEmail, hashCode, generateOtp } from '@/server/hashing';
beforeEach(() => { process.env.HASH_PEPPER = 'pepper'; });
describe('hashing', () => {
  it('normalizes case and whitespace', () => expect(hashEmail('  Jo@Meta.com ')).toBe(hashEmail('jo@meta.com')));
  it('is a 64-char hex digest and not the raw email', () => {
    const h = hashEmail('jo@meta.com'); expect(h).toMatch(/^[0-9a-f]{64}$/); expect(h).not.toContain('meta');
  });
  it('depends on the pepper', () => { const a = hashEmail('x@y.com'); process.env.HASH_PEPPER = 'other'; expect(hashEmail('x@y.com')).not.toBe(a); });
  it('separates code and email namespaces', () => expect(hashCode('123456')).not.toBe(hashEmail('123456')));
  it('generates 6-digit otps', () => { for (let i = 0; i < 50; i++) expect(generateOtp()).toMatch(/^\d{6}$/); });
});
