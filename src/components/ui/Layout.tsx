import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

const WIDTHS = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', studio: 'max-w-[62rem]', xl: 'max-w-6xl' } as const;

/** Page body: consistent gutters, width and the spring-in entrance. */
export function Page({
  width = 'lg',
  className = '',
  children,
  ...rest
}: { width?: keyof typeof WIDTHS; className?: string; children: ReactNode } & Omit<React.ComponentProps<'main'>, 'className' | 'children'>) {
  return (
    <main
      className={`mx-auto flex w-full ${WIDTHS[width]} flex-1 animate-enter flex-col gap-6 px-4 pt-6 pb-16 sm:px-6 sm:pt-10 sm:pb-24 ${className}`}
      {...rest}
    >
      {children}
    </main>
  );
}

/** Large title + supporting line + trailing actions. */
export function PageHeader({
  title,
  eyebrow,
  subtitle,
  actions,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="text-title-1 text-label">{title}</h1>
        {subtitle && <div className="max-w-prose text-callout text-label-2">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

/** Section heading used inside pages. */
export function SectionTitle({ id, children, trailing }: { id?: string; children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-1">
      <h2 id={id} className="text-title-3 text-label">
        {children}
      </h2>
      {trailing}
    </div>
  );
}

export function Card({
  as: As = 'div',
  className = '',
  children,
  ...rest
}: { as?: 'div' | 'section' | 'li' | 'article' | 'aside'; className?: string; children: ReactNode } & Record<string, unknown>) {
  return (
    <As className={`card ${className}`} {...rest}>
      {children}
    </As>
  );
}

const NOTICE_ICON: Record<string, IconName> = { info: 'info', success: 'checkCircle', warning: 'exclamation', error: 'exclamation', neutral: 'info' };
const NOTICE_TONE: Record<string, string> = {
  info: 'text-accent',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
  neutral: 'text-label-2',
};

/** Inline status / completion / warning / error feedback. Extra props (testids, roles) pass to the root. */
export function Notice({
  tone = 'neutral',
  icon,
  className = '',
  children,
  ...rest
}: {
  tone?: 'info' | 'success' | 'warning' | 'error' | 'neutral';
  icon?: IconName;
  className?: string;
  children: ReactNode;
} & Record<string, unknown>) {
  return (
    <div className={`notice notice-${tone} ${className}`} {...rest}>
      <Icon name={icon ?? NOTICE_ICON[tone]} size={18} className={`mt-px flex-none ${NOTICE_TONE[tone]}`} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Rounded glyph tile used for list leading icons and feature cards. */
export function IconTile({ name, tone = 'accent', size = 'md' }: { name: IconName; tone?: 'accent' | 'neutral' | 'success' | 'warning'; size?: 'md' | 'lg' }) {
  const tones = {
    accent: 'bg-accent-tint text-accent',
    neutral: 'bg-fill text-label-2',
    success: 'bg-success-tint text-success',
    warning: 'bg-warning-tint text-warning',
  };
  const dim = size === 'lg' ? 'h-11 w-11 rounded-[0.8rem]' : 'h-9 w-9 rounded-[0.65rem]';
  return (
    <span className={`inline-flex flex-none items-center justify-center ${dim} ${tones[tone]}`}>
      <Icon name={name} size={size === 'lg' ? 22 : 18} />
    </span>
  );
}

/** Empty state: icon, message, optional action. */
export function EmptyState({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <IconTile name={icon} tone="neutral" size="lg" />
      <p className="text-headline text-label">{title}</p>
      {children && <div className="max-w-sm text-subhead text-label-2">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Key figure tile. */
export function Stat({ label, value, children, ...rest }: { label: string; value: ReactNode; children?: ReactNode } & Record<string, unknown>) {
  return (
    <div className="card flex flex-col gap-1 p-4 sm:p-5" {...rest}>
      <span className="text-footnote font-medium text-label-2">
        {label}
        <span className="sr-only">: </span>
      </span>
      <span className="tabular text-title-2 text-label">{value}</span>
      {children}
    </div>
  );
}
