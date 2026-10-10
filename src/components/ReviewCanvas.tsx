'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { submitReviewAction } from '@/app/actions/reviews';
import { validateTranscript, type Segment } from '@/lib/dictation/transcript';
import type { ReviewerTicketView } from '@/server/reviews';
import { Countdown } from './Countdown';
import { DictationStudio } from './DictationStudio';
import { PdfCanvas } from './PdfCanvas';
import { PinList, type EditablePin } from './PinList';
import { ScopeBadge } from './ScopeBadge';

const pill = 'rounded-full border px-2 py-0.5 text-xs';

export function ReviewCanvas({ ticket, resumeUrl }: { ticket: ReviewerTicketView; resumeUrl: string }) {
  const router = useRouter();
  const [pins, setPins] = useState<EditablePin[]>([]);
  const [activePinId, setActivePinId] = useState<string | undefined>();
  const [segments, setSegments] = useState<Segment[]>([]);
  const [summary, setSummary] = useState('');
  const [highPotential, setHighPotential] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Shared layouts keep the previous page's scroll offset; start the canvas at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const savedPins = pins.filter((p) => p.saved);
  const transcript = validateTranscript(segments);
  const missing: string[] = [];
  if (savedPins.length < 3) missing.push(`${3 - savedPins.length} more saved pin note${3 - savedPins.length === 1 ? '' : 's'}`);
  if (!transcript.ok) missing.push('a valid dictated transcript');
  const canSubmit = missing.length === 0 && !pending;

  function addPin(p: { page: number; x: number; y: number }) {
    const id = crypto.randomUUID();
    // Only one unsaved pin at a time.
    setPins((cur) => [...cur.filter((x) => x.saved), { id, ...p, note: '', saved: false }]);
    setActivePinId(id);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await submitReviewAction(ticket.id, {
        pins: savedPins.map((p) => ({ page: p.page, x: p.x, y: p.y, note: p.note.trim() })),
        segments,
        summary,
        highPotential,
      });
      if (res.ok) router.push('/reviewer?submitted=1');
      else setError(res.error.message);
    });
  }

  const deadline = ticket.claimExpiresAt ?? ticket.hardDeadline;
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8" data-ticket-id={ticket.id}>
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-2xl font-bold">Review canvas</h1>
        <ScopeBadge mode={ticket.mode} />
        {ticket.express && <span className={`${pill} border-amber-500 font-semibold`}>EXPRESS</span>}
        {ticket.studentDomain && <span className={pill}>Verified Student · {ticket.studentDomain}</span>}
        {ticket.companyName && <span className="text-sm">{ticket.companyName}</span>}
        {ticket.roleWeights.map((r) => (
          <span key={r.label} className={pill}>
            {r.weight}% {r.label}
          </span>
        ))}
        <span className="ml-auto text-sm">
          Due in <Countdown deadline={deadline} />
        </span>
      </header>

      {ticket.coverLetterText && (
        <section className="rounded border p-3" aria-labelledby="cover-h">
          <h2 id="cover-h" className="mb-2 text-sm font-semibold">Cover letter / cold DM to audit</h2>
          <p className="whitespace-pre-wrap text-sm">{ticket.coverLetterText}</p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PdfCanvas url={resumeUrl} pins={pins} onAddPin={addPin} activePinId={activePinId} onSelectPin={setActivePinId} />
        <aside className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Pin notes</h2>
          <PinList
            pins={pins}
            activePinId={activePinId}
            onSelect={setActivePinId}
            onNoteChange={(id, note) => setPins((c) => c.map((p) => (p.id === id ? { ...p, note } : p)))}
            onSave={(id) => setPins((c) => c.map((p) => (p.id === id && p.note.trim() ? { ...p, saved: true } : p)))}
            onDelete={(id) => setPins((c) => c.filter((p) => p.id !== id))}
          />
        </aside>
      </div>

      <DictationStudio segments={segments} onChange={setSegments} />

      <label className="flex flex-col gap-1 text-sm">
        Summary (optional)
        <textarea className="rounded border p-2" rows={3} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={highPotential} onChange={(e) => setHighPotential(e.target.checked)} />
        High Potential Candidate — Request Connection
      </label>
      {missing.length > 0 && <p className="text-sm">To submit you still need: {missing.join(', ')}.</p>}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={!canSubmit}
        onClick={submit}
        className="w-fit rounded bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
      >
        Submit review
      </button>
    </main>
  );
}
