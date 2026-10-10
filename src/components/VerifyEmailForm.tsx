'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { confirmOtpAction, requestOtpAction, startInboundAction } from '@/app/actions/verification';

type Purpose = 'student' | 'work';

const MESSAGES: Record<string, string> = {
  invalid_email: 'That does not look like a valid email address.',
  not_student_domain: 'Student verification needs a .edu email address.',
  unknown_company: 'We do not support that company email domain yet.',
  already_verified_elsewhere: 'That email is already verified on another account.',
  bad_code: 'That code is not correct. Check the email and try again.',
  expired: 'That code has expired. Send a new one.',
  locked: 'Too many wrong attempts. Send a new code.',
  not_found: 'We could not find that verification. Send a new code.',
  auth_failed: 'We could not authenticate the sender of that email.',
  rate_limited: 'Too many codes requested. Try again in an hour.',
  internal: 'Something went wrong. Please try again.',
};

export function VerifyEmailForm({ purpose }: { purpose: Purpose }) {
  const router = useRouter();
  const [tab, setTab] = useState<'code' | 'inbound'>('code');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [alias, setAlias] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = purpose === 'student' ? 'Student email' : 'Work email';
  const source = purpose === 'student' ? 'student' : 'work';
  const dest = purpose === 'student' ? '/applicant?verified=student' : '/reviewer/tags?welcome=1';

  function fail(c: string) {
    setError(MESSAGES[c] ?? MESSAGES.internal);
  }

  function send() {
    setError(null);
    startTransition(async () => {
      const r = await requestOtpAction(purpose, email);
      if (r.ok) setVerificationId(r.data.verificationId);
      else fail(r.error.code);
    });
  }

  function verify() {
    if (!verificationId) return;
    setError(null);
    startTransition(async () => {
      const r = await confirmOtpAction(verificationId, code);
      if (r.ok) router.push(dest);
      else fail(r.error.code);
    });
  }

  function generate() {
    setError(null);
    startTransition(async () => {
      const r = await startInboundAction(purpose);
      if (r.ok) setAlias(r.data.alias);
      else fail(r.error.code);
    });
  }

  const tabCls = (active: boolean) =>
    `rounded-md border px-3 py-1.5 text-sm ${active ? 'bg-foreground text-background' : ''}`;
  const btn = 'rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60';
  const input = 'rounded-md border px-3 py-2 font-normal';

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" className="flex gap-2">
        <button type="button" role="tab" aria-selected={tab === 'code'} className={tabCls(tab === 'code')} onClick={() => setTab('code')}>
          Email me a code
        </button>
        <button type="button" role="tab" aria-selected={tab === 'inbound'} className={tabCls(tab === 'inbound')} onClick={() => setTab('inbound')}>
          I&apos;ll send an email
        </button>
      </div>

      {tab === 'code' ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            {label}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={input} />
          </label>
          <button type="button" onClick={send} disabled={pending || !email} className={btn}>
            Send code
          </button>
          {verificationId && (
            <>
              <label className="flex flex-col gap-1 text-sm font-medium">
                6-digit code
                <input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" className={input} />
              </label>
              <button type="button" onClick={verify} disabled={pending || code.trim().length < 6} className={btn}>
                Verify
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {alias ? (
            <>
              <p className="text-sm">
                Send any email to this address from your {source} account within 24 hours:
              </p>
              <code data-testid="inbound-alias" className="rounded-md border px-3 py-2 text-sm">
                {alias}
              </code>
              <button type="button" onClick={() => router.refresh()} className="rounded-md border px-4 py-2 text-sm">
                Check status
              </button>
            </>
          ) : (
            <button type="button" onClick={generate} disabled={pending} className={btn}>
              Generate verification address
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <p className="text-xs text-neutral-500">We never store your email address — only a one-way hash and the domain.</p>
    </div>
  );
}
