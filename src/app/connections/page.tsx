import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { listConnections } from '@/server/connections';
import { ConnectionResponseButtons } from '@/components/ConnectionResponseButtons';
import { Icon } from '@/components/ui/Icon';
import { EmptyState, IconTile, Page, PageHeader } from '@/components/ui/Layout';

const LABEL = { pending: 'Pending', declined: 'Declined', accepted: 'Connected' } as const;

export default async function ConnectionsPage() {
  const { id } = await requireUser();
  const rows = await listConnections(id);
  return (
    <Page>
      <PageHeader
        title="Connections"
        subtitle="Accepting reveals your name and email to this reviewer, and theirs to you. Referrals are optional and never paid."
      />
      {rows.length === 0 ? (
        <EmptyState icon="bubble" title="No connections yet.">
          When a reviewer flags you as a high-potential candidate, the request shows up here.
        </EmptyState>
      ) : (
        <ul className="list-group" style={{ ['--inset' as string]: '4.25rem' }}>
          {rows.map((c) => (
            <li key={c.id} data-testid="connection-row" className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
              {c.role === 'applicant' && c.status === 'pending' ? (
                <>
                  <IconTile name="sparkles" />
                  <span className="min-w-0 flex-1 text-callout text-label">
                    <span className="font-semibold">{c.reviewerAlias}</span> at {c.companyName} flagged you as a high-potential candidate
                  </span>
                  <ConnectionResponseButtons connectionId={c.id} />
                </>
              ) : (
                <>
                  <IconTile name={c.role === 'applicant' ? 'building' : 'person'} tone="neutral" />
                  <span className="min-w-0 flex-1 text-callout font-medium text-label">
                    {c.role === 'applicant' ? `${c.reviewerAlias} at ${c.companyName}` : 'Candidate you flagged'}
                  </span>
                  <span
                    data-testid="connection-status"
                    className={`pill ${c.status === 'accepted' ? 'pill-success' : c.status === 'pending' ? 'pill-warning' : ''}`}
                  >
                    {LABEL[c.status]}
                  </span>
                  {c.status === 'accepted' && (
                    <Link href={`/connections/${c.id}`} className="btn btn-tinted btn-sm">
                      <Icon name="bubble" size={16} />
                      Open chat
                    </Link>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
