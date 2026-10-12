'use client';
import { useState, useTransition } from 'react';
import { retryCheckout } from '@/app/actions/tickets';

export function ResumeCheckoutButton({ ticketId }: { ticketId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      {error && (
        <span role="alert" className="text-footnote text-error">
          {error}
        </span>
      )}
      <button
        type="button"
        disabled={pending}
        className="btn btn-tinted btn-sm"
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
    </span>
  );
}
