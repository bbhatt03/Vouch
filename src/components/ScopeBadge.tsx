export function ScopeBadge({ mode }: { mode: 'general' | 'specialized' }) {
  return (
    <span data-testid="scope-badge" className={`pill tracking-[0.04em] ${mode === 'general' ? '' : 'pill-accent'}`}>
      {mode === 'general' ? 'GENERAL' : 'SPECIALIZED'}
    </span>
  );
}
