'use client';
import type { ReviewerCard } from '@/server/matching';

function turnaround(min: number | null): string {
  if (min == null) return 'No turnaround data yet';
  const h = Math.round(min / 60);
  return h >= 1 ? `Avg turnaround ~${h}h` : `Avg turnaround ~${min}m`;
}

export function ReviewerPicker({
  cards,
  value,
  onChange,
}: {
  cards: ReviewerCard[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  if (cards.length === 0) return <p className="text-subhead text-label-2">No reviewers are available for this company yet.</p>;
  return (
    <div role="radiogroup" aria-label="Available reviewers" className="grid gap-3 sm:grid-cols-2">
      {cards.map((c) => {
        const on = value === c.userId;
        return (
          <label
            key={c.userId}
            data-testid="reviewer-card"
            className={`pressable flex cursor-pointer flex-col gap-1 rounded-[1.125rem] border p-4 ${
              on ? 'border-accent-fill bg-accent-tint shadow-[0_0_0_1px_var(--accent-fill)]' : 'border-separator hover:bg-fill-2'
            }`}
          >
            <span className="flex items-center gap-2.5 text-headline text-label">
              <input type="radio" className="radio" name="direct-reviewer" checked={on} onChange={() => onChange(c.userId)} />
              {c.alias}
            </span>
            <span className="pl-[2.0625rem] text-subhead text-label">{c.companyName}</span>
            {c.tags.length > 0 && <span className="pl-[2.0625rem] text-footnote text-label-2">{c.tags.join(' · ')}</span>}
            <span className="pl-[2.0625rem] text-footnote text-label-2">{turnaround(c.avgTurnaroundMinutes)}</span>
          </label>
        );
      })}
    </div>
  );
}
