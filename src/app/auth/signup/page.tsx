'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { signUpAction } from './actions';

export default function SignUpPage() {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-2xl font-bold">Create your CampusCue account</h1>
      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Full name
          <input name="fullName" type="text" required autoComplete="name" className="rounded-md border px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className="rounded-md border px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Password
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="rounded-md border px-3 py-2 font-normal" />
        </label>
        {state?.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60">
          Create account
        </button>
      </form>
      <p className="text-sm">
        Already have an account?{' '}
        <Link href="/auth/login" className="underline">
          Log in
        </Link>
      </p>
    </main>
  );
}
