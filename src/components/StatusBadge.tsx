import type { TicketStatus } from '@/lib/sla';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  draft: 'Draft',
  pending_payment: 'Awaiting payment',
  queued: 'In queue',
  claimed: 'In review',
  submitted: 'Completed',
  completed: 'Completed',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

const TONE: Record<TicketStatus, string> = {
  draft: '',
  pending_payment: 'pill-warning',
  queued: 'pill-accent',
  claimed: 'pill-accent',
  submitted: 'pill-success',
  completed: 'pill-success',
  refunded: 'pill-warning',
  cancelled: '',
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span data-testid="status-badge" className={`pill ${TONE[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
