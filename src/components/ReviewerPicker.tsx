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
  if (cards.length === 0) return <p className="text-sm text-gray-600">No reviewers are available for this company yet.</p>;
  return (
    <div role="radiogroup" aria-label="Available reviewers" className="grid gap-3 sm:grid-cols-2">
      {cards.map((c) => (
        <label key={c.userId} data-testid="reviewer-card" className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 ${value === c.userId ? 'border-foreground bg-foreground/5' : ''}`}>
          <span className="flex items-center gap-2 font-medium">
            <input type="radio" name="direct-reviewer" checked={value === c.userId} onChange={() => onChange(c.userId)} />
            {c.alias}
          </span>
          <span className="text-sm">{c.companyName}</span>
          {c.tags.length > 0 && <span className="text-xs text-gray-600">{c.tags.join(' · ')}</span>}
          <span className="text-xs text-gray-600">{turnaround(c.avgTurnaroundMinutes)}</span>
        </label>
      ))}
    </div>
  );
}
