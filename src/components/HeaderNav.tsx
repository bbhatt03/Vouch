'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sectionMode } from './ModeToggle';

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

// Section roots ("Active Reviews", "Queue") also own their detail pages; other items match by prefix.
const ROOT_CHILDREN: Record<string, RegExp> = {
  '/applicant': /^\/applicant\/reviews\/(?!new(\/|$))/,
  '/reviewer': /^\/reviewer\/review\//,
};
const matches = (path: string, href: string) =>
  path === href || (href in ROOT_CHILDREN ? ROOT_CHILDREN[href].test(path) : path.startsWith(`${href}/`));

export function HomeLink({ mode }: { mode: 'applicant' | 'reviewer' }) {
  const current = sectionMode(usePathname(), mode);
  return (
    <Link
      href={current === 'reviewer' ? '/reviewer' : '/applicant'}
      className="flex items-center gap-2 rounded-lg text-[1.1875rem] font-semibold tracking-[-0.022em] text-label"
    >
      <VouchMark />
      Vouch
    </Link>
  );
}

export function VouchMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="flex-none">
      <rect width="28" height="28" rx="7.5" fill="var(--accent-fill)" />
      <path d="m8 14.5 4 4L20 9.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeaderNav({ mode, pendingConnections }: { mode: 'applicant' | 'reviewer'; pendingConnections: number }) {
  const pathname = usePathname();
  const items = [...NAV[sectionMode(pathname, mode)], ['/connections', 'Connections'] as const];
  // Longest matching href wins, so /applicant/reviews/new highlights "New Review", not "Active Reviews".
  const active = items
    .map(([href]) => href)
    .filter((href) => matches(pathname, href))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="Primary" className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:w-auto lg:overflow-visible lg:p-0">
      {items.map(([href, label]) => {
        const on = href === active;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? 'page' : undefined}
            className={`pressable inline-flex h-8 flex-none items-center gap-1.5 rounded-full px-3 text-subhead font-medium ${
              on ? 'bg-fill text-label' : 'text-label-2 hover:bg-fill-2 hover:text-label'
            }`}
          >
            {label}
            {href === '/connections' && pendingConnections > 0 && (
              <span
                data-testid="connections-badge"
                className="tabular inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-error-fill px-1 text-[0.6875rem] font-semibold text-white"
              >
                {pendingConnections}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
