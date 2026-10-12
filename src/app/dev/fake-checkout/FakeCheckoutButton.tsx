'use client';
import { useState } from 'react';

export function FakeCheckoutButton({ sessionId, label }: { sessionId: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/dev/fake-checkout-complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const json = (await res.json()) as { ok: boolean; redirect?: string; error?: { message: string } };
      if (json.ok && json.redirect) {
        window.location.assign(json.redirect);
        return;
      }
      setError(json.error?.message ?? 'Payment failed.');
    } catch {
      setError('Payment failed.');
    }
    setBusy(false);
  }
  return (
    <div className="flex flex-col">
      <button type="button" data-testid="fake-pay" onClick={pay} disabled={busy} className="btn btn-primary btn-lg w-full">
        {label}
      </button>
      {error && <p role="alert" className="mt-2 text-center text-footnote text-error">{error}</p>}
    </div>
  );
}
