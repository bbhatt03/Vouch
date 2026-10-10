'use client';
import { normalizeWeights } from '@/lib/match-score';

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
    <div className="flex flex-col gap-3">
      {selectedIds.length < MAX_ROLES && (
        <label className="flex flex-col gap-1 text-sm">
          Add role
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onChange({ ...weights, [e.target.value]: 50 });
            }}
            className="rounded border px-2 py-1"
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
      {selectedIds.map((id) => {
        const role = roles.find((r) => r.id === id);
        if (!role) return null;
        return (
          <div key={id} className="flex items-center gap-3">
            <label className="flex flex-1 items-center gap-3 text-sm">
              <span className="w-32">{role.label}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={weights[id]}
                onChange={(e) => onChange({ ...weights, [id]: Number(e.target.value) })}
                className="flex-1"
              />
            </label>
            <span data-testid={`role-weight-${role.slug}`} className="w-12 text-right text-sm font-medium">
              {normalized[id]}%
            </span>
            <button
              type="button"
              className="text-sm underline"
              onClick={() => {
                const next = { ...weights };
                delete next[id];
                onChange(next);
              }}
            >
              Remove {role.label}
            </button>
          </div>
        );
      })}
    </div>
  );
}
