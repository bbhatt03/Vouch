/** Returns a same-origin relative path for post-auth redirects, or `fallback`. */
export function safeNext(n: string | null | undefined, fallback = '/applicant'): string {
  if (!n || n[0] !== '/') return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(n)) return fallback;
  try {
    const u = new URL(n, 'http://x');
    if (u.origin !== 'http://x') return fallback;
    return u.pathname + u.search;
  } catch {
    return fallback;
  }
}
