import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { adminSupabase } from '@/lib/supabase/admin';
import { getUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { handleCheckoutCompleted } from '@/server/tickets';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (paymentsMode() !== 'fake') return new NextResponse('Not found', { status: 404 });
  const user = await getUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: 'unauthorized', message: 'Please log in.' } }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { sessionId?: unknown } | null;
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : '';
  if (!sessionId) return NextResponse.json({ ok: false, error: { code: 'invalid_input', message: 'Missing session.' } }, { status: 400 });

  const { data: ticket } = await adminSupabase()
    .from('tickets')
    .select('id,price_cents')
    .eq('stripe_checkout_session_id', sessionId)
    .eq('applicant_id', user.id)
    .maybeSingle();
  if (!ticket) return NextResponse.json({ ok: false, error: { code: 'not_found', message: 'Checkout not found.' } }, { status: 404 });

  const r = await handleCheckoutCompleted({
    sessionId,
    paymentIntentId: `fake_pi_${randomUUID()}`,
    ticketId: ticket.id,
    amountCents: ticket.price_cents,
  });
  if (!r.ok) return NextResponse.json(r, { status: 400 });
  return NextResponse.json({ ok: true, redirect: `${env.appUrl()}/applicant/reviews/${ticket.id}?paid=1` });
}
