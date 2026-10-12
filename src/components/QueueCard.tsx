'use client';
import { motion } from 'motion/react';
import { formatCents } from '@/lib/pricing';
import type { QueueItem } from '@/server/matching';
import { Countdown } from './Countdown';
import { ScopeBadge } from './ScopeBadge';
import { Icon } from './ui/Icon';

export function QueueCard({ item, onClaim, busy, index = 0 }: { item: QueueItem; onClaim: (id: string) => void; busy: boolean; index?: number }) {
  const deadline = item.express && item.expressDeadline ? item.expressDeadline : item.hardDeadline;
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { type: 'spring', bounce: 0, duration: 0.45, delay: Math.min(index, 6) * 0.04 } }}
      exit={{ opacity: 0, scale: 0.97 }}
      data-testid="queue-card"
      data-ticket-id={item.ticketId}
      className="card flex flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <ScopeBadge mode={item.mode} />
        {item.express && (
          <span className="pill pill-warning">
            <Icon name="bolt" size={12} />
            EXPRESS
          </span>
        )}
        {item.studentDomain && <span className="pill pill-success">Verified Student · {item.studentDomain}</span>}
        {item.isDirect && <span className="pill">DIRECT</span>}
        {item.isV2 && <span className="pill">V2</span>}
        <span className="tabular ml-auto text-title-3 text-label">
          <span className="sr-only">Payout </span>
          {formatCents(item.payoutCents)}
        </span>
      </div>
      <p className="text-callout">
        <span className="font-semibold text-label">{item.companyName ?? 'Any company'}</span>
        {item.industryLabel && <span className="text-label-2"> · {item.industryLabel}</span>}
      </p>
      {item.roleWeights.length > 0 && (
        <ul className="flex flex-col gap-2">
          {item.roleWeights.map((r) => (
            <li key={r.tagId} className="flex flex-col gap-1 text-footnote">
              <span className="flex justify-between text-label-2">
                <span>{r.label}</span>
                <span className="tabular font-medium text-label">{r.weight}%</span>
              </span>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-fill">
                <motion.div
                  className="h-full origin-left rounded-full bg-accent-fill"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: r.weight / 100 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.7, delay: 0.1 }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-separator pt-4 text-subhead text-label-2">
        {item.mode === 'specialized' && (
          <span data-testid="match-score" className="inline-flex items-center gap-1 font-semibold text-accent">
            Match {item.matchPercent}%
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Icon name="clock" size={15} />
          Due in <Countdown deadline={deadline} />
        </span>
        {item.hasCoverLetter && (
          <span data-testid="cover-letter-indicator" className="inline-flex items-center gap-1.5">
            <Icon name="mail" size={15} />
            Includes cover letter / cold DM
          </span>
        )}
        <button type="button" disabled={busy} onClick={() => onClaim(item.ticketId)} className="btn btn-primary btn-sm ml-auto">
          Start review
        </button>
      </div>
    </motion.li>
  );
}
