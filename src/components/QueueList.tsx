'use client';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { claimAction, refreshQueue } from '@/app/actions/queue';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import type { QueueItem } from '@/server/matching';
import { AnimatePresence } from 'motion/react';
import { QueueCard } from './QueueCard';
import { EmptyState, Notice } from './ui/Layout';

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
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {items.length === 0 ? (
        <EmptyState icon="doc" title="No matching tickets right now.">
          New tickets appear here automatically. Broaden your tags to see more.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={true}>
            {items.map((i, idx) => (
              <QueueCard key={i.ticketId} item={i} onClaim={claim} busy={pending} index={idx} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
