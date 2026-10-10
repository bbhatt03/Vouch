import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { listApplicantTickets } from '@/server/tickets';
import { now } from '@/lib/clock';
import { timeRemaining } from '@/lib/sla';
import { StatusBadge } from '@/components/StatusBadge';
import { ScopeBadge } from '@/components/ScopeBadge';
import { ResumeCheckoutButton } from '@/components/ResumeCheckoutButton';

export default async function ApplicantDashboard() {
  const { id, profile } = await requireUser();
  const tickets = await listApplicantTickets(id);
  const current = now();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Applicant Dashboard</h1>
        <Link href="/applicant/reviews/new" className="rounded-md bg-foreground px-4 py-2 font-medium text-background">
          New Review
        </Link>
      </div>
      {!profile.student_verified_at && (
        <p className="mt-4 rounded border p-3 text-sm">
          <Link href="/applicant/verify-student" className="underline">
            Get your Verified Student badge
          </Link>
        </p>
      )}
      <h2 className="mb-2 mt-6 font-semibold">Your reviews</h2>
      {tickets.length === 0 ? (
        <p className="text-sm text-gray-600">No reviews yet. Start with New Review.</p>
      ) : (
        <ul className="space-y-2">
          {tickets.map((t) => {
            const deadline = t.expressDeadline ?? t.hardDeadline;
            const active = t.status === 'queued' || t.status === 'claimed';
            return (
              <li key={t.id} data-testid="ticket-row" className="flex flex-wrap items-center gap-3 rounded border p-3">
                <span className="font-medium">{t.companyName ?? 'Any company'}</span>
                <ScopeBadge mode={t.mode} />
                <StatusBadge status={t.status} />
                <span className="text-sm text-gray-600">{new Date(t.createdAt).toLocaleDateString()}</span>
                {active && deadline && <span className="text-sm">{timeRemaining(new Date(deadline), current)} left</span>}
                <span className="ml-auto flex gap-4 text-sm">
                  {(t.status === 'draft' || t.status === 'pending_payment') && <ResumeCheckoutButton ticketId={t.id} />}
                  <Link href={`/applicant/reviews/${t.id}`} className="underline">
                    View
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
