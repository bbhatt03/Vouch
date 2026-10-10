'use client';
import { useEffect, useState } from 'react';
import { timeRemaining } from '@/lib/sla';

export function Countdown({ deadline, label }: { deadline: string; label?: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, []);
  const text = now ? timeRemaining(new Date(deadline), now) : '…';
  return (
    <span data-testid="countdown" suppressHydrationWarning>
      {label ? `${label} ` : ''}
      {text}
    </span>
  );
}
