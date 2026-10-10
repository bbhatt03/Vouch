import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { adminSupabase } from '@/lib/supabase/admin';
import { getUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { releasePendingPayouts } from '@/server/payouts';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (paymentsMode() !== 'fake') return new NextResponse('Not found', { status: 404 });
  const user = await getUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: 'unauthorized', message: 'Please log in.' } }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { account?: unknown; return?: unknown } | null;
  const account = typeof body?.account === 'string' ? body.account : '';
  if (!account) return NextResponse.json({ ok: false, error: { code: 'invalid_input', message: 'Missing account.' } }, { status: 400 });

  const { data: rp } = await adminSupabase()
    .from('reviewer_profiles')
    .update({ payouts_enabled: true })
    .eq('stripe_account_id', account)
    .eq('user_id', user.id)
    .select('user_id')
    .maybeSingle();
  if (!rp) return NextResponse.json({ ok: false, error: { code: 'not_found', message: 'Account not found.' } }, { status: 404 });
  await releasePendingPayouts(user.id);

  const ret = typeof body?.return === 'string' && body.return.startsWith(env.appUrl()) ? body.return : `${env.appUrl()}/reviewer/payouts?returned=1`;
  return NextResponse.json({ ok: true, redirect: ret });
}
