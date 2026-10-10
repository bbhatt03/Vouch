import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { listConnections } from '@/server/connections';
import { ConnectionResponseButtons } from '@/components/ConnectionResponseButtons';

const LABEL = { pending: 'Pending', declined: 'Declined', accepted: 'Connected' } as const;

export default async function ConnectionsPage() {
  const { id } = await requireUser();
  const rows = await listConnections(id);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <h1 className="text-2xl font-bold">Connections</h1>
      <p className="mt-2 text-sm text-gray-600">
        Accepting reveals your name and email to this reviewer, and theirs to you. Referrals are optional and never paid.
      </p>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-gray-600">No connections yet.</p>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((c) => (
            <li key={c.id} data-testid="connection-row" className="flex flex-wrap items-center gap-3 rounded border p-3">
              {c.role === 'applicant' && c.status === 'pending' ? (
                <>
                  <span>
                    {c.reviewerAlias} at {c.companyName} flagged you as a high-potential candidate
                  </span>
                  <ConnectionResponseButtons connectionId={c.id} />
                </>
              ) : (
                <>
                  <span>
                    {c.role === 'applicant' ? `${c.reviewerAlias} at ${c.companyName}` : 'Candidate you flagged'}
                  </span>
                  <span data-testid="connection-status" className="rounded-full border px-2 py-0.5 text-xs">
                    {LABEL[c.status]}
                  </span>
                  {c.status === 'accepted' && (
                    <Link href={`/connections/${c.id}`} className="ml-auto underline">
                      Open chat
                    </Link>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
