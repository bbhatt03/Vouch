'use client';

export type FeedbackMode = 'general' | 'specialized';

const OPTIONS: { value: FeedbackMode; label: string; description: string }[] = [
  { value: 'general', label: 'General Feedback', description: 'Any verified employee at the company — framing, formatting, narrative, culture fit. Fastest.' },
  { value: 'specialized', label: 'Specialized Feedback', description: 'Routed to verified role experts — hard skills and domain depth.' },
];

export function FeedbackModeToggle({ value, onChange }: { value: FeedbackMode; onChange: (m: FeedbackMode) => void }) {
  return (
    <div role="radiogroup" aria-label="Feedback mode options" className="grid gap-3 sm:grid-cols-2">
      {OPTIONS.map((o) => {
        const on = value === o.value;
        return (
          <label
            key={o.value}
            className={`pressable flex cursor-pointer flex-col gap-1.5 rounded-[1.125rem] border p-4 ${
              on ? 'border-accent-fill bg-accent-tint shadow-[0_0_0_1px_var(--accent-fill)]' : 'border-separator hover:bg-fill-2'
            }`}
          >
            <span className="flex items-center gap-2.5 text-headline text-label">
              <input type="radio" className="radio" name="feedback-mode" value={o.value} checked={on} onChange={() => onChange(o.value)} />
              {o.label}
            </span>
            <span className="pl-[2.0625rem] text-footnote text-label-2">{o.description}</span>
          </label>
        );
      })}
    </div>
  );
}
