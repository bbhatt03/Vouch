'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useActionState } from 'react';
import { AuthShell, TextField } from '@/components/AuthShell';
import { Notice } from '@/components/ui/Layout';
import { loginAction } from './actions';

function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const next = useSearchParams().get('next') ?? '';
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <TextField label="Password" name="password" type="password" required autoComplete="current-password" />
      {state?.error && (
        <Notice tone="error" role="alert">
          {state.error}
        </Notice>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full">
        Log in
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in to Vouch"
      subtitle="Welcome back."
      footer={
        <>
          New here?{' '}
          <Link href="/auth/signup" className="link">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
