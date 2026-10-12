import type { Segment } from '@/lib/dictation/transcript';
import { Icon } from './ui/Icon';

export function TranscriptView({ segments }: { segments: Segment[] }) {
  return (
    <section data-testid="transcript" aria-label="Transcript" className="card flex flex-col gap-3 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-title-3 text-label">
          <Icon name="mic" size={20} className="text-accent" />
          Transcript
        </h2>
        <p className="text-footnote text-label-2">Dictated by your reviewer · typed edits marked</p>
      </div>
      <p className="max-w-[68ch] text-body text-label">
        {segments.map((s) =>
          s.source === 'typed' ? (
            <span key={s.id} className="rounded bg-fill px-0.5 italic underline decoration-label-3 decoration-dotted underline-offset-4" title="typed edit">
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
