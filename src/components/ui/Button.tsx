import Link from 'next/link';
import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'tinted' | 'plain' | 'destructive' | 'label';
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Class list for anything that should look and press like a button (buttons, links, labels). */
export function btn(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return ['btn', `btn-${variant}`, size === 'md' ? '' : `btn-${size}`, extra].filter(Boolean).join(' ');
}

type Common = { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant, size, className = '', type = 'button', ...rest }: Common & ComponentProps<'button'>) {
  return <button type={type} className={btn(variant, size, className)} {...rest} />;
}

export function ButtonLink({ variant, size, className = '', ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link className={btn(variant, size, className)} {...rest} />;
}
