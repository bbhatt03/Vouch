import { env } from '@/lib/env';
import { safeEqual } from '@/server/safe-compare';
import { handleInbound, type InboundEmail } from '@/server/verification';

function secretMatches(given: string | null): boolean {
  return !!given && safeEqual(given, env.inboundSecret());
}

export async function POST(req: Request): Promise<Response> {
  if (!secretMatches(req.headers.get('x-inbound-secret'))) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
  let body: InboundEmail;
  try {
    body = (await req.json()) as InboundEmail;
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }
  if (typeof body?.From !== 'string' || typeof body?.To !== 'string') {
    return Response.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }
  const r = await handleInbound(body);
  if (!r.ok) return Response.json({ ok: false, error: r.error.code }, { status: 400 });
  return Response.json({ ok: true });
}
