/** Returns a same-origin relative path for post-auth redirects, or `fallback`. */
export function safeNext(n: string | null | undefined, fallback = '/applicant'): string {
  if (!n || n[0] !== '/') return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(n)) return fallback;
  try {
    const u = new URL(n, 'http://x');
    if (u.origin !== 'http://x') return fallback;
    const out = u.pathname + u.search;
    return out.startsWith('//') ? fallback : out;
  } catch {
    return fallback;
  }
}
