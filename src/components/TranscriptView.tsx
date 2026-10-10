import type { Segment } from '@/lib/dictation/transcript';

export function TranscriptView({ segments }: { segments: Segment[] }) {
  return (
    <section data-testid="transcript" aria-label="Transcript" className="rounded border p-3 text-sm leading-relaxed">
      <p className="mb-2 text-xs text-gray-600">Dictated by your reviewer · typed edits marked</p>
      <p>
        {segments.map((s) =>
          s.source === 'typed' ? (
            <span key={s.id} className="border-b border-dotted border-gray-500 bg-gray-100 italic" title="typed edit">
              {s.text}{' '}
            </span>
          ) : (
            <span key={s.id}>{s.text} </span>
          ),
        )}
      </p>
    </section>
  );
}
