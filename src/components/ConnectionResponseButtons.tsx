'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { respondToConnectionAction } from '@/app/actions/connections';

export function ConnectionResponseButtons({ connectionId }: { connectionId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const respond = (accept: boolean) =>
    start(async () => {
      const r = await respondToConnectionAction(connectionId, accept);
      if (!r.ok) setError(r.error.message);
      router.refresh();
    });
  return (
    <span className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-end">
      {error && <span className="text-footnote text-error">{error}</span>}
      <button type="button" disabled={pending} onClick={() => respond(false)} className="btn btn-secondary btn-sm">
        Decline
      </button>
      <button type="button" disabled={pending} onClick={() => respond(true)} className="btn btn-primary btn-sm">
        Accept
      </button>
    </span>
  );
}
