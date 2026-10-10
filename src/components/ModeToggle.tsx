'use client';
import { useTransition } from 'react';
import { setMode } from '@/app/actions/mode';

export function ModeToggle({ mode }: { mode: 'applicant' | 'reviewer' }) {
  const [pending, start] = useTransition();
  const seg = (m: 'applicant' | 'reviewer', label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      disabled={pending}
      onClick={() => start(() => setMode(m))}
      className={`px-3 py-1.5 text-sm font-medium ${mode === m ? 'bg-foreground text-background' : 'bg-transparent'}`}
    >
      {label}
    </button>
  );
  return (
    <div data-testid="mode-toggle" className="inline-flex overflow-hidden rounded-md border">
      {seg('applicant', 'Applicant Mode')}
      {seg('reviewer', 'Reviewer Mode')}
    </div>
  );
}
