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
import { Icon } from './ui/Icon';
import { Notice } from './ui/Layout';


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
  const requirements = [
    { ok: savedPins.length >= 3, text: `${Math.min(savedPins.length, 3)}/3 saved pin notes` },
    { ok: transcript.ok, text: 'A valid dictated transcript' },
  ];
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 animate-enter flex-col gap-6 px-4 pt-6 pb-24 sm:px-6" data-ticket-id={ticket.id}>
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-title-2 text-label">Review canvas</h1>
        <ScopeBadge mode={ticket.mode} />
        {ticket.express && (
          <span className="pill pill-warning">
            <Icon name="bolt" size={12} />
            EXPRESS
          </span>
        )}
        {ticket.studentDomain && <span className="pill pill-success">Verified Student · {ticket.studentDomain}</span>}
        {ticket.companyName && <span className="pill">{ticket.companyName}</span>}
        {ticket.roleWeights.map((r) => (
          <span key={r.label} className="pill pill-accent">
            {r.weight}% {r.label}
          </span>
        ))}
        <span className="ml-auto inline-flex items-center gap-1.5 text-subhead font-medium text-label">
          <Icon name="clock" size={16} className="text-accent" />
          Due in <Countdown deadline={deadline} />
        </span>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="rounded-[1.375rem] bg-fill-2 lg:p-4">
          <PdfCanvas url={resumeUrl} pins={pins} onAddPin={addPin} activePinId={activePinId} onSelectPin={setActivePinId} />
        </div>
        <aside className="no-scrollbar flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {ticket.coverLetterText && (
            <section className="card p-4" aria-labelledby="cover-h">
              <h2 id="cover-h" className="mb-2 flex items-center gap-2 text-subhead font-semibold text-label">
                <Icon name="mail" size={16} className="text-accent" />
                Cover letter / cold DM to audit
              </h2>
              <p className="max-h-48 overflow-y-auto text-subhead whitespace-pre-wrap text-label">{ticket.coverLetterText}</p>
            </section>
          )}
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-headline text-label">Pin notes</h2>
            <span className={`tabular text-footnote font-medium ${savedPins.length >= 3 ? 'text-success' : 'text-label-2'}`}>
              {savedPins.length} saved · 3 required
            </span>
          </div>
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

      <div className="card p-5 sm:p-6">
        <DictationStudio segments={segments} onChange={setSegments} />
      </div>

      <section className="card flex flex-col gap-5 p-5 sm:p-6" aria-label="Finish review">
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Summary (optional)</span>
          <textarea className="input" rows={3} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <div className="flex items-center justify-between gap-4 rounded-[1rem] bg-fill-2 p-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <label htmlFor="high-potential" className="cursor-pointer text-callout font-medium text-label">
              High Potential Candidate — Request Connection
            </label>
            <p id="high-potential-hint" className="text-footnote text-label-2">
              The applicant can choose to connect. Referrals are optional and never paid.
            </p>
          </div>
          <input
            id="high-potential"
            type="checkbox"
            className="switch"
            aria-describedby="high-potential-hint"
            checked={highPotential}
            onChange={(e) => setHighPotential(e.target.checked)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-separator pt-5">
          <ul className="flex flex-col gap-1.5" aria-label="Submission checklist">
            {requirements.map((r) => (
              <li key={r.text} className={`flex items-center gap-2 text-subhead ${r.ok ? 'text-label' : 'text-label-2'}`}>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors ${r.ok ? 'bg-success text-canvas' : 'ring-[1.5px] ring-fill-strong ring-inset'}`}
                  aria-hidden="true"
                >
                  {r.ok && <Icon name="check" size={12} strokeWidth={3} />}
                </span>
                <span className="sr-only">{r.ok ? 'Done: ' : 'Needed: '}</span>
                {r.text}
              </li>
            ))}
          </ul>
          <button type="button" disabled={!canSubmit} onClick={submit} className="btn btn-primary btn-lg ml-auto max-sm:w-full">
            Submit review
          </button>
        </div>
        {missing.length > 0 && <p className="text-footnote text-label-2">To submit you still need: {missing.join(', ')}.</p>}
        {error && (
          <Notice tone="error" role="alert">
            {error}
          </Notice>
        )}
      </section>
    </main>
  );
}
