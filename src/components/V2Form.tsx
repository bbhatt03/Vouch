'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { submitV2 } from '@/app/actions/tickets';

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
      <label className="flex flex-col gap-1 text-sm">
        Revised resume
        <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="rounded border p-2">
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </label>
      <Link href={`/applicant/resumes/new?returnTo=/applicant/reviews/${parentId}/v2`} className="text-sm underline">
        Upload a new resume
      </Link>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending || !resumeId} className="self-start rounded bg-foreground px-4 py-2 text-background disabled:opacity-60">
        Send to the same reviewer
      </button>
    </form>
  );
}
