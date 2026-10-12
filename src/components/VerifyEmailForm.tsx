'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { confirmOtpAction, requestOtpAction, startInboundAction } from '@/app/actions/verification';
import { Icon } from './ui/Icon';
import { Notice } from './ui/Layout';
import { SegmentThumb } from './ui/motion';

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

  const tab_ = (id: 'code' | 'inbound', text: string) => (
    <button type="button" role="tab" aria-selected={tab === id} className="segment" onClick={() => setTab(id)}>
      {tab === id && <SegmentThumb layoutId={`verify-tab-${purpose}`} />}
      {text}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" className="segmented w-full">
        {tab_('code', 'Email me a code')}
        {tab_('inbound', "I'll send an email")}
      </div>

      {tab === 'code' ? (
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="field-label">{label}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              placeholder={purpose === 'student' ? 'you@university.edu' : 'you@company.com'}
              className="input"
            />
          </label>
          <button type="button" onClick={send} disabled={pending || !email} className={verificationId ? 'btn btn-secondary' : 'btn btn-primary'}>
            Send code
          </button>
          {verificationId && (
            <div className="flex animate-enter flex-col gap-4 border-t border-separator pt-4">
              <p className="flex items-center gap-2 text-subhead text-label-2">
                <Icon name="mail" size={16} className="text-accent" />
                Check your inbox for a 6-digit code.
              </p>
              <label className="flex flex-col gap-1.5">
                <span className="field-label">6-digit code</span>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="one-time-code"
                  className="input tabular text-center font-mono text-title-3 tracking-[0.5em]"
                />
              </label>
              <button type="button" onClick={verify} disabled={pending || code.trim().length < 6} className="btn btn-primary">
                Verify
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {alias ? (
            <>
              <p className="text-subhead text-label">Send any email to this address from your {source} account within 24 hours:</p>
              <code data-testid="inbound-alias" className="rounded-xl bg-fill-2 px-4 py-3 font-mono text-subhead break-all text-label">
                {alias}
              </code>
              <button type="button" onClick={() => router.refresh()} className="btn btn-secondary">
                Check status
              </button>
            </>
          ) : (
            <>
              <p className="text-subhead text-label-2">We&apos;ll give you a one-time address. Email it from your {source} account and we&apos;ll verify the sender.</p>
              <button type="button" onClick={generate} disabled={pending} className="btn btn-primary">
                Generate verification address
              </button>
            </>
          )}
        </div>
      )}

      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      <p className="flex items-start gap-2 text-footnote text-label-2">
        <Icon name="lock" size={14} className="mt-0.5 flex-none" />
        We never store your email address — only a one-way hash and the domain.
      </p>
    </div>
  );
}
