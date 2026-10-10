import { env } from '@/lib/env';
import { safeEqual } from '@/server/safe-compare';
import { runSlaSweep } from '@/server/sla-worker';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(req: Request): Promise<Response> {
  if (!safeEqual(req.headers.get('authorization') ?? '', `Bearer ${env.cronSecret()}`)) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
  let now: Date | undefined;
  const raw = new URL(req.url).searchParams.get('now');
  if (raw && env.allowTestClock()) {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return Response.json({ ok: false, error: 'bad_now' }, { status: 400 });
    now = d;
  }
  return Response.json(await runSlaSweep(now));
}

export const GET = handle;
export const POST = handle;
