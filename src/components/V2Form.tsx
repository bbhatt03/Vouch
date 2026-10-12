'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { submitV2 } from '@/app/actions/tickets';
import { Icon } from './ui/Icon';
import { Notice } from './ui/Layout';

export function V2Form({ parentId, resumes }: { parentId: string; resumes: { id: string; label: string }[] }) {
  const router = useRouter();
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          setError(null);
          const r = await submitV2(parentId, resumeId);
          if (r.ok) router.push(`/applicant/reviews/${r.data.ticketId}`);
          else setError(r.error.message);
        });
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Revised resume</span>
        <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="input">
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </label>
      <Link href={`/applicant/resumes/new?returnTo=/applicant/reviews/${parentId}/v2`} className="btn btn-tinted btn-sm self-start">
        <Icon name="upload" size={16} />
        Upload a new resume
      </Link>
      {error && <Notice tone="error" role="alert">{error}</Notice>}
      <button type="submit" disabled={pending || !resumeId} className="btn btn-primary mt-2 w-full sm:w-auto sm:self-end">
        Send to the same reviewer
      </button>
    </form>
  );
}
