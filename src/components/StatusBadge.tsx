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

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span data-testid="status-badge" className="rounded-full border px-2 py-0.5 text-xs font-medium">
      {STATUS_LABELS[status]}
    </span>
  );
}
