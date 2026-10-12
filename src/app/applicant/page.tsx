import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { listApplicantTickets } from '@/server/tickets';
import { now } from '@/lib/clock';
import { timeRemaining } from '@/lib/sla';
import { StatusBadge } from '@/components/StatusBadge';
import { ScopeBadge } from '@/components/ScopeBadge';
import { ResumeCheckoutButton } from '@/components/ResumeCheckoutButton';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { EmptyState, IconTile, Page, PageHeader, SectionTitle } from '@/components/ui/Layout';

export default async function ApplicantDashboard() {
  const { id, profile } = await requireUser();
  const tickets = await listApplicantTickets(id);
  const current = now();
  return (
    <Page>
      <PageHeader
        title="Applicant Dashboard"
        subtitle="Track your reviews, deadlines and results in one place."
        actions={
          <ButtonLink href="/applicant/reviews/new">
            <Icon name="plus" size={18} />
            New Review
          </ButtonLink>
        }
      />
      {!profile.student_verified_at && (
        <div className="card flex items-center gap-4 p-4 sm:p-5">
          <IconTile name="shield" tone="success" />
          <div className="min-w-0 flex-1">
            <p className="text-callout font-medium text-label">
              <Link href="/applicant/verify-student" className="link">
                Get your Verified Student badge
              </Link>
            </p>
            <p className="text-footnote text-label-2">Reviewers see it on your tickets. Verify any .edu address in about a minute.</p>
          </div>
          <Icon name="chevronRight" size={18} className="flex-none text-label-3" />
        </div>
      )}
      <section aria-labelledby="reviews-h" className="flex flex-col gap-3">
        <SectionTitle id="reviews-h">Your reviews</SectionTitle>
        {tickets.length === 0 ? (
          <EmptyState icon="doc" title="No reviews yet" action={<ButtonLink href="/applicant/reviews/new" variant="tinted">Start with New Review</ButtonLink>}>
            Order a review and a verified employee will send pinned, dictated feedback within 48 hours.
          </EmptyState>
        ) : (
          <ul className="list-group" style={{ ['--inset' as string]: '4.25rem' }}>
            {tickets.map((t) => {
              const deadline = t.expressDeadline ?? t.hardDeadline;
              const active = t.status === 'queued' || t.status === 'claimed';
              return (
                <li key={t.id} data-testid="ticket-row" className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                  <IconTile name="doc" tone={active ? 'accent' : 'neutral'} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-headline text-label">{t.companyName ?? 'Any company'}</span>
                      <ScopeBadge mode={t.mode} />
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-footnote text-label-2">
                      <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                      {active && deadline && (
                        <span className="inline-flex items-center gap-1 font-medium text-label">
                          <Icon name="clock" size={14} className="text-accent" />
                          {timeRemaining(new Date(deadline), current)} left
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="flex items-center gap-2 text-subhead max-sm:w-full max-sm:justify-end">
                    {(t.status === 'draft' || t.status === 'pending_payment') && <ResumeCheckoutButton ticketId={t.id} />}
                    <Link href={`/applicant/reviews/${t.id}`} className="btn btn-secondary btn-sm">
                      View
                      <Icon name="chevronRight" size={15} className="-mr-1" />
                    </Link>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Page>
  );
}
