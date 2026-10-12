'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveReviewerTagsAction } from '@/app/actions/reviewer';
import { Notice } from './ui/Layout';

export type TagOption = { id: string; label: string; kind: 'industry' | 'role' };

export function TagPicker({ tags, initial }: { tags: TagOption[]; initial: string[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function save() {
    setError(null);
    const hasRole = tags.some((t) => t.kind === 'role' && selected.has(t.id));
    if (!hasRole) {
      setError('Pick at least one role tag');
      return;
    }
    startTransition(async () => {
      const r = await saveReviewerTagsAction([...selected]);
      if (r.ok) router.push('/reviewer');
      else setError(r.error.message);
    });
  }

  const group = (title: string, kind: 'industry' | 'role', hint: string) => (
    <fieldset className="card flex flex-col gap-4 p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">
        <p className="text-title-3 text-label">{title}</p>
        <p className="text-footnote text-label-2">{hint}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags
          .filter((t) => t.kind === kind)
          .map((t) => {
            const on = selected.has(t.id);
            return (
              <label
                key={t.id}
                className={`pressable inline-flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-4 pl-2 text-subhead font-medium ${
                  on ? 'border-accent-fill bg-accent-tint text-accent' : 'border-separator text-label hover:bg-fill-2'
                }`}
              >
                <input type="checkbox" className="check" checked={on} onChange={() => toggle(t.id)} />
                {t.label}
              </label>
            );
          })}
      </div>
    </fieldset>
  );

  return (
    <div className="flex flex-col gap-5">
      {group('Industries', 'industry', 'Optional. Where your experience applies.')}
      {group('Roles', 'role', 'Pick at least one. Specialized tickets are matched on these.')}
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      <button type="button" onClick={save} disabled={pending} className="btn btn-primary self-start max-sm:w-full">
        Save tags
      </button>
    </div>
  );
}
