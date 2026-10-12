import { requireUser } from '@/server/auth';
import { countPendingForApplicant } from '@/server/connections';
import { ModeToggle } from './ModeToggle';
import { HeaderNav, HomeLink } from './HeaderNav';
import { Icon } from './ui/Icon';

export async function AppHeader() {
  const { id, profile } = await requireUser();
  const mode = profile.active_mode;
  const pendingConnections = await countPendingForApplicant(id);
  return (
    <header className="material scroll-edge sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap lg:gap-x-5">
        <HomeLink mode={mode} />
        <ModeToggle mode={mode} />
        <div className="order-last w-full min-w-0 lg:order-none lg:w-auto">
          <HeaderNav mode={mode} pendingConnections={pendingConnections} />
        </div>
        <div className="ml-auto flex flex-none items-center gap-2">
          {profile.student_verified_at && (
            <span data-testid="student-badge" className="pill pill-success max-md:hidden">
              <Icon name="checkCircle" size={14} />
              <span className="max-2xl:sr-only">Verified Student · </span>
              {profile.student_domain}
            </span>
          )}
          <form action="/auth/logout" method="post">
            <button type="submit" className="btn btn-plain btn-sm px-2.5 text-label-2 hover:text-label">
              <Icon name="logout" size={17} />
              <span className="max-sm:sr-only">Log out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
