import { describe, it, expect } from 'vitest';
import { createUser, admin } from './helpers';
import type { Result } from '@/lib/result';
import { startOtp, confirmOtp, startInbound, handleInbound } from '@/server/verification';
import { waitForEmail, extractOtp } from '../e2e/helpers/mailbox';

function data<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code}`);
  return r.data;
}

describe('verification', () => {
  it('verifies a work email via OTP and creates a reviewer profile without storing the email', async () => {
    const u = await createUser();
    const email = `rev.${Date.now()}@acme.test`;
    const s = await startOtp(u.id, 'work', email); expect(s.ok).toBe(true);
    const code = extractOtp((await waitForEmail(email)).text);
    const c = await confirmOtp(u.id, data(s).verificationId, code);
    expect(c).toEqual({ ok: true, data: { purpose: 'work', domain: 'acme.test' } });
    const rp = await admin().from('reviewer_profiles').select('*').eq('user_id', u.id).single();
    expect(rp.data?.alias).toMatch(/^Reviewer #[0-9A-F]{4}$/);
    expect(JSON.stringify(rp.data)).not.toContain(email);
    const ev = await admin().from('email_verifications').select('*').eq('user_id', u.id);
    expect(JSON.stringify(ev.data)).not.toContain(email);
  });
  it('rejects unknown company domains and non-.edu student emails', async () => {
    const u = await createUser();
    expect((await startOtp(u.id, 'work', 'a@unknown-co.com')).ok).toBe(false);
    expect((await startOtp(u.id, 'student', 'a@gmail.com'))).toMatchObject({ ok: false, error: { code: 'not_student_domain' } });
  });
  it('locks after 5 bad codes and rejects expired codes', async () => {
    const u = await createUser();
    const s = data(await startOtp(u.id, 'student', `s.${Date.now()}@stateu.edu`));
    for (let i = 0; i < 5; i++) await confirmOtp(u.id, s.verificationId, '000000');
    expect(await confirmOtp(u.id, s.verificationId, '000000')).toMatchObject({ ok: false, error: { code: 'locked' } });
    const s2 = data(await startOtp(u.id, 'student', `t.${Date.now()}@stateu.edu`));
    const later = new Date(Date.now() + 11 * 60_000);
    expect(await confirmOtp(u.id, s2.verificationId, '123456', later)).toMatchObject({ ok: false, error: { code: 'expired' } });
  });
  it('sets the student badge and blocks reuse by another account', async () => {
    const a = await createUser(); const b = await createUser();
    const email = `stud.${Date.now()}@stateu.edu`;
    const s = data(await startOtp(a.id, 'student', email));
    await confirmOtp(a.id, s.verificationId, extractOtp((await waitForEmail(email)).text));
    const p = await admin().from('profiles').select('student_domain, student_verified_at').eq('id', a.id).single();
    expect(p.data?.student_domain).toBe('stateu.edu');
    expect(await startOtp(b.id, 'student', email)).toMatchObject({ ok: false, error: { code: 'already_verified_elsewhere' } });
  });
  it('verifies via inbound email and rejects failed SPF/DKIM', async () => {
    const u = await createUser();
    const s = data(await startInbound(u.id, 'work'));
    expect(await handleInbound({ From: 'x@acme.test', To: s.alias, DkimPass: false })).toMatchObject({ ok: false, error: { code: 'auth_failed' } });
    // Fail closed: missing SPF/DKIM results are not a pass.
    expect(await handleInbound({ From: 'x@acme.test', To: s.alias })).toMatchObject({ ok: false, error: { code: 'auth_failed' } });
    expect(await handleInbound({ From: 'x@acme.test', To: s.alias, SpfPass: true })).toMatchObject({ ok: false, error: { code: 'auth_failed' } });
    expect(await handleInbound({ From: 'x@acme.test', To: s.alias, DkimPass: true })).toMatchObject({ ok: false, error: { code: 'auth_failed' } });
    const r = await handleInbound({ From: `Jane <jane.${Date.now()}@acme.test>`, To: s.alias, SpfPass: true, DkimPass: true });
    expect(r).toMatchObject({ ok: true, data: { userId: u.id, purpose: 'work', domain: 'acme.test' } });
  });
  it('counts parallel wrong guesses atomically', async () => {
    const u = await createUser();
    const email = `par.${Date.now()}@stateu.edu`;
    const s = data(await startOtp(u.id, 'student', email));
    const code = extractOtp((await waitForEmail(email)).text);
    await Promise.all(Array.from({ length: 10 }, () => confirmOtp(u.id, s.verificationId, '000000')));
    expect(await confirmOtp(u.id, s.verificationId, code)).toMatchObject({ ok: false, error: { code: 'locked' } });
  });
  it('invalidates earlier codes when a new one is requested', async () => {
    const u = await createUser();
    const first = data(await startOtp(u.id, 'student', `a.${Date.now()}@stateu.edu`));
    data(await startOtp(u.id, 'student', `b.${Date.now()}@stateu.edu`));
    expect(await confirmOtp(u.id, first.verificationId, '123456')).toMatchObject({ ok: false, error: { code: 'not_found' } });
  });
  it('rate limits code requests to 5 per hour', async () => {
    const u = await createUser();
    for (let i = 0; i < 5; i++) data(await startOtp(u.id, 'student', `r${i}.${Date.now()}@stateu.edu`));
    expect(await startOtp(u.id, 'student', `r6.${Date.now()}@stateu.edu`)).toMatchObject({ ok: false, error: { code: 'rate_limited' } });
  });
});
