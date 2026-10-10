import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { countPendingForApplicant } from '@/server/connections';
import { ModeToggle } from './ModeToggle';

const NAV = {
  applicant: [
    ['/applicant/resumes', 'My Resumes'],
    ['/applicant/reviews/new', 'New Review'],
    ['/applicant', 'Active Reviews'],
  ],
  reviewer: [
    ['/reviewer', 'Queue'],
    ['/reviewer/tags', 'Tags'],
    ['/reviewer/payouts', 'Payouts'],
  ],
} as const;

export async function AppHeader() {
  const { id, profile } = await requireUser();
  const mode = profile.active_mode;
  const pendingConnections = await countPendingForApplicant(id);
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-6 py-3">
      <Link href={mode === 'reviewer' ? '/reviewer' : '/applicant'} className="text-lg font-bold">
        CampusCue
      </Link>
      <ModeToggle mode={mode} />
      <nav className="flex gap-4 text-sm">
        {NAV[mode].map(([href, label]) => (
          <Link key={label} href={href}>
            {label}
          </Link>
        ))}
        <Link href="/connections">
          Connections
          {pendingConnections > 0 && (
            <span data-testid="connections-badge" className="ml-1 rounded-full bg-foreground px-1.5 text-xs text-background">
              {pendingConnections}
            </span>
          )}
        </Link>
      </nav>
      <div className="ml-auto flex items-center gap-3">
        {profile.student_verified_at && (
          <span data-testid="student-badge" className="rounded-full border px-2 py-0.5 text-xs">
            Verified Student · {profile.student_domain}
          </span>
        )}
        <form action="/auth/logout" method="post">
          <button type="submit" className="text-sm underline">
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
