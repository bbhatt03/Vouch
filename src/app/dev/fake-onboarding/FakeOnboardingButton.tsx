'use client';
import { useState } from 'react';

export function FakeOnboardingButton({ account, returnUrl }: { account: string; returnUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function complete() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/dev/fake-onboarding-complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ account, return: returnUrl }),
      });
      const json = (await res.json()) as { ok: boolean; redirect?: string; error?: { message: string } };
      if (json.ok && json.redirect) {
        window.location.assign(json.redirect);
        return;
      }
      setError(json.error?.message ?? 'Onboarding failed.');
    } catch {
      setError('Onboarding failed.');
    }
    setBusy(false);
  }
  return (
    <div>
      <button type="button" data-testid="fake-onboarding-complete" onClick={complete} disabled={busy} className="rounded bg-black px-4 py-2 text-white disabled:opacity-50">
        Complete onboarding (test)
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
