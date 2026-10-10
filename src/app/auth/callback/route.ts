import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const rawNext = searchParams.get('next') ?? '/applicant';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/applicant';
  const supabase = await createServerSupabase();

  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  let failed = true;
  if (code) {
    failed = !!(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    failed = !!(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }
  if (failed) return NextResponse.redirect(`${origin}/auth/login?error=confirmation_failed`);
  return NextResponse.redirect(`${origin}${next}`);
}
