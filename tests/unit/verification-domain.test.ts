import { describe, it, expect } from 'vitest';
import { emailDomain, isStudentDomain } from '@/server/verification';
describe('domains', () => {
  it('extracts lowercase domain', () => expect(emailDomain('A@Sub.StateU.EDU')).toBe('sub.stateu.edu'));
  it('rejects junk', () => { expect(emailDomain('nope')).toBeNull(); expect(emailDomain('a@')).toBeNull(); });
  it('detects .edu', () => { expect(isStudentDomain('stateu.edu')).toBe(true); expect(isStudentDomain('edu.com')).toBe(false); });
});
