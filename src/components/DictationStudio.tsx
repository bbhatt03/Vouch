'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createSpeechEngine, isSpeechSupported } from '@/lib/dictation/speech-engine';
import { DEFAULT_RULES, makeSpeechSegment, makeTypedSegment, validateTranscript, type Segment } from '@/lib/dictation/transcript';
import { Icon } from './ui/Icon';
import { Notice } from './ui/Layout';

const noop = () => () => {};

export function DictationStudio({ segments, onChange }: { segments: Segment[]; onChange: (s: Segment[]) => void }) {
  // null = server render / not yet known
  const supported = useSyncExternalStore(noop, () => isSpeechSupported(), () => null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState(false);
  const segRef = useRef(segments);
  const onChangeRef = useRef(onChange);
  const engineRef = useRef<ReturnType<typeof createSpeechEngine> | null>(null);

  useEffect(() => {
    segRef.current = segments;
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (!supported) return;
    const engine = createSpeechEngine({
      onEvent: (e) => {
        if (e.type === 'final') {
          const next = [...segRef.current, makeSpeechSegment(e.text, e.startedAt, e.endedAt)];
          segRef.current = next;
          setInterim('');
          onChangeRef.current(next);
        } else if (e.type === 'interim') setInterim(e.text);
        else if (e.type === 'state') {
          setListening(e.listening);
          if (!e.listening) setInterim('');
        } else setSpeechError(e.message);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [supported]);

  if (supported === null) return null;
  if (!supported) {
    return (
      <Notice tone="warning" data-testid="speech-unsupported" role="alert">
        The review canvas requires Chrome, Edge, or Safari for dictation.
      </Notice>
    );
  }

  const check = validateTranscript(segments);
  const { speechWords, typedWords, totalWords } = check.stats;
  const typedPct = totalWords > 0 ? Math.round((typedWords / totalWords) * 100) : 0;

  const blockPaste = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setPasteNotice(true);
  };
  const update = (id: string, text: string) => {
    const next = segments.map((s) => (s.id === id ? { ...s, text } : s));
    segRef.current = next;
    onChange(next);
  };

  let speechN = 0;
  let typedN = 0;
  const spokenPct = Math.min(100, Math.round((speechWords / DEFAULT_RULES.minSpeechWords) * 100));
  return (
    <section className="flex flex-col gap-4" aria-labelledby="dictation-h">
      <div>
        <h2 id="dictation-h" className="text-title-3 text-label">
          Dictate your feedback
        </h2>
        <p className="text-footnote text-label-2">Speak naturally — each pause becomes an editable segment.</p>
      </div>

      <div
        className={`flex flex-wrap items-center gap-3 rounded-[1.125rem] p-3 transition-colors duration-300 sm:p-4 ${
          listening ? 'bg-error-tint' : 'bg-fill-2'
        }`}
      >
        {listening ? (
          <button type="button" onClick={() => engineRef.current?.stop()} className="btn btn-destructive">
            <span className="h-3 w-3 rounded-[3px] bg-white" aria-hidden="true" />
            Stop dictation
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSpeechError(null);
              engineRef.current?.start();
            }}
            className="btn btn-primary"
          >
            <Icon name="mic" size={18} />
            Start dictation
          </button>
        )}
        {listening ? (
          <span data-testid="listening-indicator" className="flex animate-enter items-center gap-2.5 text-subhead font-semibold text-error">
            <span className="live-dot h-2.5 w-2.5 rounded-full bg-error-fill" aria-hidden="true" />
            Listening…
            <span className="wave flex h-5 items-center gap-[3px]" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2 text-subhead text-label-2">
            <span className="h-2.5 w-2.5 rounded-full bg-fill-strong" aria-hidden="true" />
            Microphone off
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            const next = [...segments, makeTypedSegment('', Date.now())];
            segRef.current = next;
            onChange(next);
          }}
          className="btn btn-secondary btn-sm sm:ml-auto"
        >
          <Icon name="plus" size={16} />
          Add typed note
        </button>
      </div>
      {speechError && (
        <Notice tone="error" role="alert">
          {speechError}
        </Notice>
      )}
      {interim && (
        <p data-testid="interim-text" className="animate-fade rounded-[1rem] bg-fill-2 px-4 py-3 text-callout text-label-2 italic">
          {interim}
        </p>
      )}
      {segments.length > 0 && (
        <div className="flex flex-col gap-3">
          {segments.map((s) => {
            const label = s.source === 'speech' ? `Segment ${++speechN}` : `Typed note ${++typedN}`;
            return (
              <div key={s.id} className="flex animate-enter flex-col gap-1.5">
                <span className="flex items-center gap-1.5 text-caption font-semibold text-label-2" aria-hidden="true">
                  <Icon name={s.source === 'speech' ? 'mic' : 'doc'} size={13} className={s.source === 'speech' ? 'text-accent' : ''} />
                  {label}
                  <span className="font-normal">· {s.source === 'speech' ? 'dictated' : 'typed'}</span>
                </span>
                <textarea
                  aria-label={label}
                  className={`input text-subhead ${s.source === 'typed' ? 'bg-fill-2' : ''}`}
                  rows={2}
                  maxLength={5000}
                  value={s.text}
                  onChange={(e) => update(s.id, e.target.value)}
                  onPaste={blockPaste}
                  onDrop={blockPaste}
                />
              </div>
            );
          })}
        </div>
      )}
      {pasteNotice && (
        <p role="status" data-testid="paste-notice" className="flex items-center gap-1.5 text-footnote font-medium text-warning">
          <Icon name="exclamation" size={15} />
          Pasting is disabled — dictate your feedback.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-fill" aria-hidden="true">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-spring ${spokenPct >= 100 ? 'bg-success' : 'bg-accent-fill'}`}
            style={{ width: `${spokenPct}%` }}
          />
        </div>
        <p data-testid="transcript-stats" className="tabular text-footnote text-label-2">
          Spoken words: {speechWords}/{DEFAULT_RULES.minSpeechWords} · Typed: {typedPct}% (max {Math.round(DEFAULT_RULES.maxTypedRatio * 100)}%)
        </p>
      </div>
      {check.errors.length > 0 && (
        <ul data-testid="transcript-errors" className="flex flex-col gap-1 text-footnote text-error">
          {check.errors.map((m) => (
            <li key={m} className="flex items-start gap-1.5">
              <span aria-hidden="true">•</span>
              {m}
            </li>
          ))}
        </ul>
      )}
      <p className="flex items-start gap-1.5 text-caption text-label-2">
        <Icon name="lock" size={13} className="mt-px flex-none" />
        Audio is handled by your browser&apos;s speech service. Vouch never records or stores audio — only the text transcript.
      </p>
    </section>
  );
}
