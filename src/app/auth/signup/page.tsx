'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { AuthShell, TextField } from '@/components/AuthShell';
import { Notice } from '@/components/ui/Layout';
import { signUpAction } from './actions';

export default function SignUpPage() {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  return (
    <AuthShell
      title="Create your Vouch account"
      subtitle="Get reviewed, or review for others — one account does both."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/auth/login" className="link">
            Log in
          </Link>
        </>
      }
    >
      <form action={action} className="flex flex-col gap-4">
        <TextField label="Full name" name="fullName" type="text" required autoComplete="name" />
        <TextField label="Email" name="email" type="email" required autoComplete="email" />
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Password</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="pw-hint" className="input" />
          <span id="pw-hint" className="field-hint">
            At least 8 characters.
          </span>
        </label>
        {state?.error && (
          <Notice tone="error" role="alert">
            {state.error}
          </Notice>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full">
          Create account
        </button>
      </form>
    </AuthShell>
  );
}
