'use client';

import { useState } from 'react';

export function ViewResumeLink({ id }: { id: string }) {
  const [err, setErr] = useState(false);
  return (
    <>
      <a
        href={`/api/resumes/${id}/url`}
        className="underline"
        onClick={async (e) => {
          e.preventDefault();
          setErr(false);
          const res = await fetch(`/api/resumes/${id}/url`);
          if (!res.ok) return setErr(true);
          const { url } = (await res.json()) as { url: string };
          window.open(url, '_blank', 'noopener');
        }}
      >
        View redacted copy
      </a>
      {err && <span className="ml-2 text-sm text-red-700">Could not open.</span>}
    </>
  );
}
