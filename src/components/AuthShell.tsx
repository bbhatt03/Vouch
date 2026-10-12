import Link from 'next/link';
import type { ReactNode } from 'react';
import { VouchMark } from './HeaderNav';

/** Centered single-task layout for sign in / sign up / confirmation. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:py-20">
      <div className="flex w-full max-w-[25rem] animate-enter flex-col gap-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <Link href="/" aria-label="Vouch home" className="rounded-[0.6rem]">
            <VouchMark size={44} />
          </Link>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-title-2 text-label">{title}</h1>
            {subtitle && <p className="text-subhead text-label-2">{subtitle}</p>}
          </div>
        </div>
        <div className="card p-6 sm:p-7">{children}</div>
        {footer && <div className="text-center text-subhead text-label-2">{footer}</div>}
      </div>
    </main>
  );
}

/** A labelled text field with the label above, as on Apple's forms. */
export function TextField({ label, ...input }: { label: string } & React.ComponentProps<'input'>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="field-label">{label}</span>
      <input className="input" {...input} />
    </label>
  );
}
