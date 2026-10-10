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
    <span className="ml-auto flex items-center gap-2">
      {error && <span className="text-sm text-red-700">{error}</span>}
      <button type="button" disabled={pending} onClick={() => respond(true)} className="rounded-md bg-foreground px-3 py-1 text-sm text-background">
        Accept
      </button>
      <button type="button" disabled={pending} onClick={() => respond(false)} className="rounded-md border px-3 py-1 text-sm">
        Decline
      </button>
    </span>
  );
}
