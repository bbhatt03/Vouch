'use client';
import { normalizeWeights } from '@/lib/match-score';
import { Icon } from './ui/Icon';

export type RoleTag = { id: string; slug: string; label: string };
export const MAX_ROLES = 3;

export function RoleBalanceSliders({
  roles,
  weights,
  onChange,
}: {
  roles: RoleTag[];
  weights: Record<string, number>;
  onChange: (w: Record<string, number>) => void;
}) {
  const selectedIds = Object.keys(weights);
  const normalized = normalizeWeights(weights);
  const available = roles.filter((r) => !selectedIds.includes(r.id));

  return (
    <div className="flex flex-col gap-4">
      {selectedIds.length > 0 && (
        <ul className="flex flex-col gap-1">
          {selectedIds.map((id) => {
            const role = roles.find((r) => r.id === id);
            if (!role) return null;
            return (
              <li key={id} className="flex items-center gap-3 rounded-xl bg-fill-2 py-2 pr-2 pl-3.5">
                <label className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="w-32 flex-none truncate text-subhead font-medium text-label">{role.label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={weights[id]}
                    onChange={(e) => onChange({ ...weights, [id]: Number(e.target.value) })}
                    className="min-w-[8rem] flex-1"
                  />
                </label>
                <span data-testid={`role-weight-${role.slug}`} className="tabular w-12 text-right text-subhead font-semibold text-accent">
                  {normalized[id]}%
                </span>
                <button
                  type="button"
                  className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full text-label-2 transition-[scale,background-color] duration-150 hover:bg-fill active:scale-90"
                  onClick={() => {
                    const next = { ...weights };
                    delete next[id];
                    onChange(next);
                  }}
                >
                  <Icon name="x" size={15} />
                  <span className="sr-only">Remove {role.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {selectedIds.length < MAX_ROLES && (
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Add role</span>
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onChange({ ...weights, [e.target.value]: 50 });
            }}
            className="input"
          >
            <option value="">Select a role…</option>
            {available.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
