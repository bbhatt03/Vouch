'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveReviewerTagsAction } from '@/app/actions/reviewer';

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

  const group = (title: string, kind: 'industry' | 'role') => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{title}</legend>
      {tags
        .filter((t) => t.kind === kind)
        .map((t) => (
          <label key={t.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
            {t.label}
          </label>
        ))}
    </fieldset>
  );

  return (
    <div className="flex flex-col gap-6">
      {group('Industries', 'industry')}
      {group('Roles', 'role')}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button type="button" onClick={save} disabled={pending} className="w-fit rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60">
        Save tags
      </button>
    </div>
  );
}
