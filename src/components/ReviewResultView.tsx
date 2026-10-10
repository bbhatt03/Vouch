'use client';
import { useState } from 'react';
import { PdfCanvas } from '@/components/PdfCanvas';
import { TranscriptView } from '@/components/TranscriptView';
import type { Segment } from '@/lib/dictation/transcript';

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
    <div className="flex flex-col gap-4">
      {reviewerAlias && <p className="text-sm">Reviewed by {reviewerAlias}</p>}
      <PdfCanvas url={url} pins={pins} activePinId={active} onSelectPin={setActive} />
      <ol className="flex flex-col gap-2">
        {pins.map((p, i) => (
          <li
            key={p.id}
            data-testid="result-pin"
            onClick={() => setActive(p.id)}
            className={`rounded border p-2 text-sm ${p.id === active ? 'border-foreground' : ''}`}
          >
            <span className="font-semibold">{i + 1}. Page {p.page}</span>
            <p>{p.note}</p>
          </li>
        ))}
      </ol>
      <TranscriptView segments={segments} />
      <section>
        <h2 className="mb-1 font-semibold">Summary</h2>
        <p data-testid="result-summary" className="text-sm">{summary}</p>
      </section>
    </div>
  );
}
