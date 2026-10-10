import { config } from 'dotenv';
config({ path: '.env.local' });

const INTERVAL_MS = 60_000;

async function tick(): Promise<void> {
  try {
    const res = await fetch(`${process.env.APP_URL}/api/cron/sla`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET ?? ''}` },
    });
    if (!res.ok) {
      console.log(`[sla] sweep failed with status ${res.status}`);
      return;
    }
    const r = (await res.json()) as { released: string[]; refunded: string[]; cancelled: string[]; errors: unknown[] };
    console.log(`[sla] released=${r.released.length} refunded=${r.refunded.length} cancelled=${r.cancelled.length} errors=${r.errors.length}`);
  } catch {
    console.log('[sla] app not reachable yet');
  }
}

await tick();
setInterval(() => void tick(), INTERVAL_MS);
