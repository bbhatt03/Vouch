export function ScopeBadge({ mode }: { mode: 'general' | 'specialized' }) {
  return (
    <span data-testid="scope-badge" className="rounded bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
      {mode === 'general' ? 'GENERAL' : 'SPECIALIZED'}
    </span>
  );
}
