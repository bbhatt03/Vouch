'use client';
import { useState } from 'react';
import { PdfCanvas } from '@/components/PdfCanvas';
import { TranscriptView } from '@/components/TranscriptView';
import type { Segment } from '@/lib/dictation/transcript';
import { Icon } from './ui/Icon';

type Pin = { id: string; page: number; x: number; y: number; note: string };

export function ReviewResultView({
  url,
  pins,
  segments,
  summary,
  reviewerAlias,
}: {
  url: string;
  pins: Pin[];
  segments: Segment[];
  summary: string;
  reviewerAlias: string | null;
}) {
  const [active, setActive] = useState<string | undefined>();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline justify-between gap-4 px-1">
        <h2 className="text-title-2 text-label">Your feedback</h2>
        {reviewerAlias && <p className="text-subhead text-label-2">Reviewed by {reviewerAlias}</p>}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-[1.375rem] bg-fill-2 lg:p-4">
          <PdfCanvas url={url} pins={pins} activePinId={active} onSelectPin={setActive} />
        </div>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-20" aria-label="Pin notes">
          <h3 className="flex items-center gap-2 px-1 text-headline text-label">
            <Icon name="pin" size={18} className="text-accent" />
            Pin notes
          </h3>
          <ol className="flex flex-col gap-2">
            {pins.map((p, i) => (
              <li
                key={p.id}
                data-testid="result-pin"
                onClick={() => setActive(p.id)}
                className={`pressable cursor-pointer rounded-[1rem] border bg-surface p-3.5 text-subhead ${
                  p.id === active ? 'border-accent-fill shadow-[0_0_0_1px_var(--accent-fill)]' : 'border-hairline hover:bg-surface-2'
                }`}
              >
                <span className="flex items-center gap-2 text-footnote font-semibold text-label-2">
                  <span className="tabular flex h-5 w-5 items-center justify-center rounded-full bg-[#0071e3] text-[0.6875rem] font-bold text-white">{i + 1}</span>
                  Page {p.page}
                </span>
                <p className="mt-1.5 text-label">{p.note}</p>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <TranscriptView segments={segments} />
      <section className="card p-5 sm:p-6">
        <h2 className="text-title-3 text-label">Summary</h2>
        <p data-testid="result-summary" className="mt-2 max-w-[68ch] text-body text-label">
          {summary}
        </p>
      </section>
    </div>
  );
}
