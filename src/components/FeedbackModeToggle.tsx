'use client';

export type FeedbackMode = 'general' | 'specialized';

const OPTIONS: { value: FeedbackMode; label: string; description: string }[] = [
  { value: 'general', label: 'General Feedback', description: 'Any verified employee at the company — framing, formatting, narrative, culture fit. Fastest.' },
  { value: 'specialized', label: 'Specialized Feedback', description: 'Routed to verified role experts — hard skills and domain depth.' },
];

export function FeedbackModeToggle({ value, onChange }: { value: FeedbackMode; onChange: (m: FeedbackMode) => void }) {
  return (
    <div role="radiogroup" aria-label="Feedback mode options" className="grid gap-3 sm:grid-cols-2">
      {OPTIONS.map((o) => (
        <label
          key={o.value}
          className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 ${value === o.value ? 'border-foreground bg-foreground/5' : ''}`}
        >
          <span className="flex items-center gap-2 font-medium">
            <input type="radio" name="feedback-mode" value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </span>
          <span className="text-sm text-gray-600">{o.description}</span>
        </label>
      ))}
    </div>
  );
}
