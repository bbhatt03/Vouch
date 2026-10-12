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

  // The switch flips on press (optimistic); it springs back if the server refuses.
  const toggle = (label: string, hint: string, on: boolean, onClick: () => void) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={pending}
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 py-2.5 text-left disabled:cursor-progress"
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-callout font-medium text-label">{label}</span>
        <span className="text-footnote text-label-2">{hint}</span>
      </span>
      <span className="switch-ui" aria-hidden="true" />
    </button>
  );

  return (
    <div className="flex flex-col divide-y divide-separator">
      {toggle('Auto-Accept', 'Matching tickets are assigned to you automatically.', auto, () => {
        const next = !auto;
        setAuto(next);
        apply({ autoAccept: next }, () => setAuto(!next));
      })}
      {toggle('Vacation Mode', 'Pause new tickets while you are away.', vacation, () => {
        const next = !vacation;
        setVacation(next);
        apply({ status: next ? 'vacation' : 'active' }, () => setVacation(!next));
      })}
      {error && (
        <p role="alert" className="pt-2 text-footnote text-error">
          {error}
        </p>
      )}
    </div>
  );
}
