// Mailpit client (no Playwright imports: also used by integration tests).
const BASE = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

export type Email = { subject: string; text: string; html: string };

type SearchResult = { messages?: { ID: string; Subject: string }[] };
type MessageResult = { Subject: string; Text: string; HTML: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function waitForEmail(
  to: string,
  opts: { subjectIncludes?: string; timeoutMs?: number } = {},
): Promise<Email> {
  const deadline = Date.now() + (opts.timeoutMs ?? 20_000);
  const query = encodeURIComponent(`to:"${to}"`);
  for (;;) {
    try {
      const res = await fetch(`${BASE}/api/v1/search?query=${query}`);
      if (res.ok) {
        const body = (await res.json()) as SearchResult;
        // Mailpit returns newest first.
        for (const m of body.messages ?? []) {
          if (opts.subjectIncludes && !m.Subject.includes(opts.subjectIncludes)) continue;
          const full = await fetch(`${BASE}/api/v1/message/${m.ID}`);
          if (!full.ok) continue;
          const msg = (await full.json()) as MessageResult;
          return { subject: msg.Subject, text: msg.Text ?? '', html: msg.HTML ?? '' };
        }
      }
    } catch {
      // mail catcher not reachable yet; retry until timeout
    }
    if (Date.now() > deadline) throw new Error(`Timed out waiting for email to ${to}`);
    await sleep(500);
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#x3D;/gi, '=')
    .replace(/&#38;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** First href in the HTML (or bare URL in text) whose URL contains `pathIncludes`. */
export function extractLink(html: string, pathIncludes: string): string {
  const hrefs = [...html.matchAll(/href=["']([^"']+)["']/gi)].map((m) => decodeEntities(m[1]));
  const bare = [...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => decodeEntities(m[0]));
  const found = [...hrefs, ...bare].find((u) => u.includes(pathIncludes));
  if (!found) throw new Error(`No link containing "${pathIncludes}" found in email`);
  return found;
}

export function extractOtp(text: string): string {
  const m = text.match(/\b\d{6}\b/);
  if (!m) throw new Error('No 6-digit code found in email text');
  return m[0];
}
