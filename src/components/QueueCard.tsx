'use client';
import { formatCents } from '@/lib/pricing';
import type { QueueItem } from '@/server/matching';
import { Countdown } from './Countdown';
import { ScopeBadge } from './ScopeBadge';

const pill = 'rounded-full border px-2 py-0.5 text-xs';

export function QueueCard({ item, onClaim, busy }: { item: QueueItem; onClaim: (id: string) => void; busy: boolean }) {
  const deadline = item.express && item.expressDeadline ? item.expressDeadline : item.hardDeadline;
  return (
    <li data-testid="queue-card" data-ticket-id={item.ticketId} className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <ScopeBadge mode={item.mode} />
        {item.express && <span className={`${pill} border-amber-500 font-semibold`}>EXPRESS</span>}
        {item.studentDomain && <span className={pill}>Verified Student · {item.studentDomain}</span>}
        {item.isDirect && <span className={pill}>DIRECT</span>}
        {item.isV2 && <span className={pill}>V2</span>}
        <span className="ml-auto font-semibold">{formatCents(item.payoutCents)}</span>
      </div>
      <p className="text-sm">
        <span className="font-medium">{item.companyName ?? 'Any company'}</span>
        {item.industryLabel && <span> · {item.industryLabel}</span>}
      </p>
      {item.roleWeights.length > 0 && (
        <ul className="flex flex-col gap-1">
          {item.roleWeights.map((r) => (
            <li key={r.tagId} className="text-xs">
              <span>
                {r.weight}% {r.label}
              </span>
              <div className="h-1.5 w-full rounded bg-foreground/10">
                <div className="h-1.5 rounded bg-foreground" style={{ width: `${r.weight}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {item.mode === 'specialized' && <span data-testid="match-score">Match {item.matchPercent}%</span>}
        <span>
          Due in <Countdown deadline={deadline} />
        </span>
        {item.hasCoverLetter && <span data-testid="cover-letter-indicator">Includes cover letter / cold DM</span>}
        <button
          type="button"
          disabled={busy}
          onClick={() => onClaim(item.ticketId)}
          className="ml-auto rounded-md bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-60"
        >
          Start review
        </button>
      </div>
    </li>
  );
}
