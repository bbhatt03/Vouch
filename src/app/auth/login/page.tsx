'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useActionState } from 'react';
import { loginAction } from './actions';

function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const next = useSearchParams().get('next') ?? '';
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className="rounded-md border px-3 py-2 font-normal" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="rounded-md border px-3 py-2 font-normal" />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60">
        Log in
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-2xl font-bold">Log in to CampusCue</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="text-sm">
        New here?{' '}
        <Link href="/auth/signup" className="underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
