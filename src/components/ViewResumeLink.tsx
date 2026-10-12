'use client';

import { useState } from 'react';

export function ViewResumeLink({ id }: { id: string }) {
  const [err, setErr] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      {err && <span className="text-footnote text-error">Could not open.</span>}
      <a
        href={`/api/resumes/${id}/url`}
        className="btn btn-secondary btn-sm"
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
    </span>
  );
}
