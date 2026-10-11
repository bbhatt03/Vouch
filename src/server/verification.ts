import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';
import { env } from '@/lib/env';
import { err, ok, type Result } from '@/lib/result';
import { generateOtp, generateToken, hashCode, hashEmail } from './hashing';
import { sendMail } from './mailer';

export type Purpose = 'student' | 'work';
type Company = { id: string; name: string; domain: string };

const OTP_TTL_MS = 10 * 60_000;
const INBOUND_TTL_MS = 24 * 3600_000;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;

export function emailDomain(email: string): string | null {
  const t = email.trim();
  const at = t.lastIndexOf('@');
  if (at < 1) return null;
  const d = t.slice(at + 1).toLowerCase();
  if (!d || /\s/.test(d) || !d.includes('.') || d.startsWith('.') || d.endsWith('.')) return null;
  return d;
}

export function isStudentDomain(domain: string): boolean {
  return domain.endsWith('.edu');
}

/** Exact match or subdomain (eng.meta.com -> meta.com). */
export async function resolveCompanyForDomain(domain: string): Promise<Company | null> {
  const parts = domain.toLowerCase().split('.');
  const candidates: string[] = [];
  for (let i = 0; i <= parts.length - 2; i++) candidates.push(parts.slice(i).join('.'));
  if (candidates.length === 0) return null;
  const { data } = await adminSupabase().from('companies').select('id,name,domain').in('domain', candidates);
  if (!data || data.length === 0) return null;
  // candidates are ordered most-specific first
  return candidates.map((c) => data.find((r) => r.domain === c)).find((r) => r !== undefined) ?? null;
}

async function validateEmail(
  userId: string,
  purpose: Purpose,
  email: string,
): Promise<Result<{ domain: string; emailHash: string }>> {
  const domain = emailDomain(email);
  if (!domain) return err('invalid_email', 'Enter a valid email address.');
  if (purpose === 'student') {
    if (!isStudentDomain(domain)) return err('not_student_domain', 'Student verification needs a .edu email address.');
  } else if (!(await resolveCompanyForDomain(domain))) {
    return err('unknown_company', 'We do not support that company email domain yet.');
  }
  const emailHash = hashEmail(email);
  const db = adminSupabase();
  const { data } =
    purpose === 'student'
      ? await db.from('profiles').select('id').eq('student_email_hash', emailHash).neq('id', userId).limit(1)
      : await db.from('reviewer_profiles').select('user_id').eq('work_email_hash', emailHash).neq('user_id', userId).limit(1);
  if (data && data.length > 0) return err('already_verified_elsewhere', 'That email is already verified on another account.');
  return ok({ domain, emailHash });
}

export async function startOtp(
  userId: string,
  purpose: Purpose,
  email: string,
  now: Date = new Date(),
): Promise<Result<{ verificationId: string }>> {
  const v = await validateEmail(userId, purpose, email);
  if (!v.ok) return v;
  const db = adminSupabase();
  const { count } = await db
    .from('email_verifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('purpose', purpose)
    .eq('method', 'otp')
    .gte('created_at', new Date(now.getTime() - 3600_000).toISOString());
  if ((count ?? 0) >= MAX_CODES_PER_HOUR) return err('rate_limited', 'Too many codes requested. Try again in an hour.');
  // Only the newest code stays live, so requesting codes cannot reset the attempt cap.
  await db
    .from('email_verifications')
    .update({ consumed_at: now.toISOString() })
    .eq('user_id', userId)
    .eq('purpose', purpose)
    .eq('method', 'otp')
    .is('consumed_at', null);
  const code = generateOtp();
  const { data, error } = await db
    .from('email_verifications')
    .insert({
      user_id: userId,
      purpose,
      method: 'otp',
      domain: v.data.domain,
      email_hash: v.data.emailHash,
      code_hash: hashCode(code),
      expires_at: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
    })
    .select('id')
    .single();
  if (error || !data) return err('internal', 'Could not start verification.');
  try {
    await sendMail({
      to: email.trim(),
      subject: 'Your CampusCue verification code',
      text: `Your CampusCue verification code is ${code}. It expires in 10 minutes.`,
    });
  } catch {
    await db.from('email_verifications').update({ consumed_at: now.toISOString() }).eq('id', data.id);
    console.error('Failed to send verification email');
    return err('internal', 'Could not send the verification email.');
  }
  return ok({ verificationId: data.id });
}

export async function confirmOtp(
  userId: string,
  verificationId: string,
  code: string,
  now: Date = new Date(),
): Promise<Result<{ purpose: Purpose; domain: string }>> {
  const db = adminSupabase();
  const { data: row } = await db
    .from('email_verifications')
    .select('*')
    .eq('id', verificationId)
    .eq('user_id', userId)
    .eq('method', 'otp')
    .is('consumed_at', null)
    .maybeSingle();
  if (!row || !row.code_hash || !row.email_hash || !row.domain) return err('not_found', 'Verification not found.');
  if (new Date(row.expires_at).getTime() <= now.getTime()) return err('expired', 'That code has expired.');
  // Atomically count this guess before comparing, so parallel guesses cannot exceed the cap.
  const { data: attempts } = await db.rpc('register_otp_attempt', { p_id: row.id });
  if (attempts === null || attempts === undefined) return err('not_found', 'Verification not found.');
  if (attempts > MAX_ATTEMPTS) return err('locked', 'Too many attempts. Request a new code.');
  if (hashCode(code.trim()) !== row.code_hash) return err('bad_code', 'Incorrect code.');
  // Atomic consume: only one concurrent confirmation can win.
  const { data: consumed } = await db
    .from('email_verifications')
    .update({ consumed_at: now.toISOString() })
    .eq('id', row.id)
    .is('consumed_at', null)
    .select('id');
  if (!consumed || consumed.length === 0) return err('not_found', 'Verification not found.');
  return completeVerification(userId, row.purpose, row.email_hash, row.domain);
}

export async function startInbound(
  userId: string,
  purpose: Purpose,
  now: Date = new Date(),
): Promise<Result<{ verificationId: string; alias: string }>> {
  const token = generateToken(8);
  const { data, error } = await adminSupabase()
    .from('email_verifications')
    .insert({
      user_id: userId,
      purpose,
      method: 'inbound',
      inbound_token: token,
      expires_at: new Date(now.getTime() + INBOUND_TTL_MS).toISOString(),
    })
    .select('id')
    .single();
  if (error || !data) return err('internal', 'Could not start verification.');
  return ok({ verificationId: data.id, alias: `verify+${token}@${env.inboundDomain()}` });
}

export type InboundEmail = {
  From: string;
  To: string;
  Subject?: string;
  Headers?: { Name: string; Value: string }[];
  SpfPass?: boolean;
  DkimPass?: boolean;
};

function parseSender(from: string): string | null {
  const m = from.match(/<([^>]+)>/);
  const addr = (m ? m[1] : from).trim();
  return emailDomain(addr) ? addr : null;
}

function parseToken(to: string): string | null {
  const m = to.match(/verify\+([A-Za-z0-9]+)@/i);
  return m ? m[1] : null;
}

export async function handleInbound(
  payload: InboundEmail,
  now: Date = new Date(),
): Promise<Result<{ userId: string; purpose: Purpose; domain: string }>> {
  const token = parseToken(payload.To ?? '');
  if (!token) return err('not_found', 'No verification token in recipient address.');
  // Fail closed: both checks must be explicitly reported as passing.
  if (payload.SpfPass !== true || payload.DkimPass !== true) {
    return err('auth_failed', 'Sender authentication (SPF/DKIM) failed.');
  }
  const sender = parseSender(payload.From ?? '');
  if (!sender) return err('invalid_email', 'Could not read the sender address.');
  const db = adminSupabase();
  const { data: row } = await db
    .from('email_verifications')
    .select('*')
    .eq('inbound_token', token)
    .eq('method', 'inbound')
    .is('consumed_at', null)
    .maybeSingle();
  if (!row) return err('not_found', 'Verification not found.');
  if (new Date(row.expires_at).getTime() <= now.getTime()) return err('expired', 'This verification link has expired.');
  const v = await validateEmail(row.user_id, row.purpose, sender);
  if (!v.ok) return v;
  const { data: consumed } = await db
    .from('email_verifications')
    .update({ consumed_at: now.toISOString(), domain: v.data.domain, email_hash: v.data.emailHash })
    .eq('id', row.id)
    .is('consumed_at', null)
    .select('id');
  if (!consumed || consumed.length === 0) return err('not_found', 'Verification not found.');
  const done = await completeVerification(row.user_id, row.purpose, v.data.emailHash, v.data.domain);
  if (!done.ok) return done;
  return ok({ userId: row.user_id, purpose: row.purpose, domain: v.data.domain });
}

function randomAlias(): string {
  return 'Reviewer #' + generateToken(2).toUpperCase();
}

export async function completeVerification(
  userId: string,
  purpose: Purpose,
  emailHash: string,
  domain: string,
): Promise<Result<{ purpose: Purpose; domain: string }>> {
  const db = adminSupabase();
  if (purpose === 'student') {
    const { error } = await db
      .from('profiles')
      .update({ student_verified_at: new Date().toISOString(), student_domain: domain, student_email_hash: emailHash })
      .eq('id', userId);
    if (error) return err('already_verified_elsewhere', 'That email is already verified on another account.');
    return ok({ purpose, domain });
  }
  const company = await resolveCompanyForDomain(domain);
  if (!company) return err('unknown_company', 'We do not support that company email domain yet.');
  const { data: existing } = await db.from('reviewer_profiles').select('user_id').eq('user_id', userId).maybeSingle();
  if (existing) {
    const { error } = await db
      .from('reviewer_profiles')
      .update({ company_id: company.id, work_email_hash: emailHash })
      .eq('user_id', userId);
    if (error) return err('already_verified_elsewhere', 'That email is already verified on another account.');
    return ok({ purpose, domain });
  }
  for (let attempt = 0; attempt < 10; attempt++) {
    const { error } = await db
      .from('reviewer_profiles')
      .insert({ user_id: userId, company_id: company.id, work_email_hash: emailHash, alias: randomAlias() });
    if (!error) return ok({ purpose, domain });
    if (error.code !== '23505') return err('internal', 'Could not save verification.');
    if (error.message.includes('work_email_hash')) {
      return err('already_verified_elsewhere', 'That email is already verified on another account.');
    }
    // alias or user_id unique conflict: retry with a new alias
  }
  return err('internal', 'Could not allocate a reviewer alias.');
}
