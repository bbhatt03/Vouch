'use client';
import { useState, useTransition } from 'react';
import { retryCheckout } from '@/app/actions/tickets';

export function ResumeCheckoutButton({ ticketId }: { ticketId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <span>
      <button
        type="button"
        disabled={pending}
        className="underline disabled:opacity-60"
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const r = await retryCheckout(ticketId);
            if (r.ok) window.location.assign(r.data.url);
            else setError(r.error.message);
          })
        }
      >
        Resume checkout
      </button>
      {error && <span role="alert" className="ml-2 text-sm text-red-700">{error}</span>}
    </span>
  );
}
