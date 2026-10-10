'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { updateReviewerSettings } from '@/app/actions/queue';

export function ReviewerSettingsToggles({ autoAccept, status }: { autoAccept: boolean; status: 'active' | 'vacation' }) {
  const router = useRouter();
  const [auto, setAuto] = useState(autoAccept);
  const [vacation, setVacation] = useState(status === 'vacation');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function apply(patch: { autoAccept?: boolean; status?: 'active' | 'vacation' }, rollback: () => void) {
    setError(null);
    startTransition(async () => {
      const r = await updateReviewerSettings(patch);
      if (!r.ok) {
        rollback();
        setError(r.error.message);
      } else router.refresh();
    });
  }

  const toggle = (label: string, on: boolean, onClick: () => void) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={pending}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm ${on ? 'bg-foreground text-background' : ''}`}
    >
      {label}: {on ? 'On' : 'Off'}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      {toggle('Auto-Accept', auto, () => {
        const next = !auto;
        setAuto(next);
        apply({ autoAccept: next }, () => setAuto(!next));
      })}
      {toggle('Vacation Mode', vacation, () => {
        const next = !vacation;
        setVacation(next);
        apply({ status: next ? 'vacation' : 'active' }, () => setVacation(!next));
      })}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
