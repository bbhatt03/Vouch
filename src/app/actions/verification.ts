'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { confirmOtp, startInbound, startOtp, type Purpose } from '@/server/verification';
import type { Result } from '@/lib/result';

function checkPurpose(p: string): p is Purpose {
  return p === 'student' || p === 'work';
}

export async function requestOtpAction(purpose: Purpose, email: string): Promise<Result<{ verificationId: string }>> {
  const user = await requireUser();
  if (!checkPurpose(purpose)) return { ok: false, error: { code: 'internal', message: 'Invalid request.' } };
  return startOtp(user.id, purpose, String(email));
}

export async function confirmOtpAction(
  verificationId: string,
  code: string,
): Promise<Result<{ purpose: Purpose; domain: string }>> {
  const user = await requireUser();
  const r = await confirmOtp(user.id, String(verificationId), String(code));
  // The header badge lives in section layouts; drop cached renders.
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}

export async function startInboundAction(purpose: Purpose): Promise<Result<{ verificationId: string; alias: string }>> {
  const user = await requireUser();
  if (!checkPurpose(purpose)) return { ok: false, error: { code: 'internal', message: 'Invalid request.' } };
  return startInbound(user.id, purpose);
}
