'use client';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { claimAction, refreshQueue } from '@/app/actions/queue';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import type { QueueItem } from '@/server/matching';
import { QueueCard } from './QueueCard';

export function QueueList({ initial }: { initial: QueueItem[] }) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reload = useCallback(async () => {
    try {
      setItems(await refreshQueue());
    } catch {
      // keep the last known queue; the next poll retries
    }
  }, []);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel('queue')
      .on('broadcast', { event: 'changed' }, () => void reload())
      .subscribe();
    const poll = setInterval(() => void reload(), 15_000);
    return () => {
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [reload]);

  function claim(id: string) {
    setError(null);
    startTransition(async () => {
      const r = await claimAction(id); // success redirects and never returns
      if (r && !r.ok) {
        setError(r.error.message);
        await reload();
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">No matching tickets right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <QueueCard key={i.ticketId} item={i} onClaim={claim} busy={pending} />
          ))}
        </ul>
      )}
    </div>
  );
}
