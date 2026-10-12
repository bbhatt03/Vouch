'use client';
import { useOptimistic, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { setMode } from '@/app/actions/mode';
import { SegmentThumb } from './ui/motion';

type Mode = 'applicant' | 'reviewer';

/** The section the user is looking at wins over the stored preference (e.g. visiting /reviewer directly). */
export function sectionMode(pathname: string, fallback: Mode): Mode {
  if (pathname === '/reviewer' || pathname.startsWith('/reviewer/')) return 'reviewer';
  if (pathname === '/applicant' || pathname.startsWith('/applicant/')) return 'applicant';
  return fallback;
}

export function ModeToggle({ mode: profileMode }: { mode: Mode }) {
  const pathname = usePathname();
  const current = sectionMode(pathname, profileMode);
  const [pending, start] = useTransition();
  // Move the thumb on press; it settles back if the action fails.
  const [shown, setShown] = useOptimistic(current);

  const seg = (m: Mode, label: string) => (
    <button
      type="button"
      aria-pressed={shown === m}
      aria-label={`${label} Mode`}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setShown(m);
          await setMode(m);
        })
      }
      className="segment disabled:cursor-default"
    >
      {shown === m && <SegmentThumb layoutId="mode-thumb" />}
      {label}
      <span className="max-2xl:hidden"> Mode</span>
    </button>
  );
  return (
    <div data-testid="mode-toggle" className="segmented" role="group" aria-label="Mode">
      {seg('applicant', 'Applicant')}
      {seg('reviewer', 'Reviewer')}
    </div>
  );
}
