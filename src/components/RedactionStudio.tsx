'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { detectPii } from '@/lib/redaction/pii-detect';
import type { PageInfo, RedactionBox } from '@/lib/redaction/types';
import { Icon } from './ui/Icon';
import { IconTile, Notice } from './ui/Layout';

const SCALE = 1.5;
const MAX_BYTES = 10 * 1024 * 1024;

type Box = RedactionBox & { id: number };

export function RedactionStudio({ fullName, returnTo }: { fullName: string; returnTo?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [label, setLabel] = useState('Resume');
  const [addMode, setAddMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<{ page: number; x0: number; y0: number; x1: number; y1: number } | null>(null);
  const canvases = useRef(new Map<number, HTMLCanvasElement>());
  const nextId = useRef(1);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      const { renderPage } = await import('@/lib/redaction/pdfjs-client');
      for (const p of pages) {
        const c = canvases.current.get(p.page);
        if (cancelled || !c) return;
        await renderPage(doc, p.page, c, SCALE);
      }
    })().catch(() => setError("We couldn't read this PDF."));
    return () => {
      cancelled = true;
    };
  }, [doc, pages]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    setDoc(null);
    setPages([]);
    setBoxes([]);
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('PDF must be 10 MB or smaller');
      return;
    }
    try {
      const { loadPdf, extractTextItems } = await import('@/lib/redaction/pdfjs-client');
      const loaded = await loadPdf(await file.arrayBuffer());
      if (loaded.numPages > 5) {
        setError('Resumes must be 5 pages or fewer');
        return;
      }
      const { items, pages: pageInfo } = await extractTextItems(loaded);
      const auto = detectPii(items, pageInfo, { fullName });
      setBoxes(auto.map((b) => ({ ...b, id: nextId.current++ })));
      setPages(pageInfo);
      setDoc(loaded);
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(
        code === 'encrypted'
          ? 'This PDF is password-protected. Remove the password and try again.'
          : "We couldn't read this PDF.",
      );
    }
  }

  function pointIn(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / SCALE, y: (e.clientY - r.top) / SCALE };
  }

  function onDown(e: React.PointerEvent<HTMLDivElement>, page: number) {
    if (!addMode) return;
    const p = pointIn(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ page, x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  }
  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag) return;
    const p = pointIn(e);
    setDrag({ ...drag, x1: p.x, y1: p.y });
  }
  function onUp(e: React.PointerEvent<HTMLDivElement>, info: PageInfo) {
    if (!drag) return;
    const p = pointIn(e);
    const left = Math.max(0, Math.min(drag.x0, p.x));
    const right = Math.min(info.width, Math.max(drag.x0, p.x));
    const top = Math.max(0, Math.min(drag.y0, p.y));
    const bottom = Math.min(info.height, Math.max(drag.y0, p.y));
    setDrag(null);
    if (right - left < 3 || bottom - top < 3) return;
    setBoxes((bs) => [
      ...bs,
      { id: nextId.current++, page: info.page, x: left, y: info.height - bottom, w: right - left, h: bottom - top, reason: 'manual' },
    ]);
  }

  async function upload() {
    if (!doc) return;
    setBusy(true);
    setError(null);
    try {
      const { rasterizeAndBurn } = await import('@/lib/redaction/rasterize');
      const bytes = await rasterizeAndBurn(doc, boxes, 2);
      const form = new FormData();
      form.set('file', new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'redacted.pdf');
      form.set('label', label);
      const res = await fetch('/api/resumes', { method: 'POST', body: form });
      const json = (await res.json()) as { ok: boolean; error?: { message: string } };
      if (!json.ok) {
        setError(json.error?.message ?? 'Upload failed.');
        setBusy(false);
        return;
      }
      router.push(returnTo ?? '/applicant/resumes');
    } catch {
      setError('Upload failed. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Notice tone="success" icon="lock">
        Your original file never leaves this browser. Only the blacked-out copy is uploaded.
      </Notice>
      <div
        className={`pressable group relative flex flex-col items-center justify-center gap-2 rounded-[1.375rem] border-2 border-dashed border-separator bg-surface text-center transition-colors focus-within:border-accent-fill hover:border-accent-fill ${
          doc ? 'px-4 py-4 sm:flex-row sm:gap-4' : 'px-6 py-12'
        }`}
      >
        <input
          id="resume-pdf"
          type="file"
          accept="application/pdf"
          onChange={onFile}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <IconTile name="upload" size={doc ? 'md' : 'lg'} />
        <div className="pointer-events-none flex flex-col gap-0.5">
          <label htmlFor="resume-pdf" className="text-headline text-label">
            Resume PDF
          </label>
          <p className="text-footnote text-label-2">
            {doc ? 'Choose a different file' : 'Drop your PDF here or click to choose · up to 10 MB, 5 pages'}
          </p>
        </div>
      </div>
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {doc && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-pressed={addMode}
              onClick={() => setAddMode((v) => !v)}
              className={`btn btn-sm ${addMode ? 'btn-label' : 'btn-secondary'}`}
            >
              <Icon name="rectangle" size={16} />
              Add blackout box
            </button>
            <span data-testid="redaction-count" className="pill pill-success tabular">
              {boxes.length} items redacted
            </span>
            <span className="text-footnote text-label-2">
              {addMode ? 'Drag across anything else you want hidden.' : 'Review the boxes. Use × to remove one.'}
            </span>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            <div className="flex w-fit flex-col gap-6">
              {pages.map((p) => (
                <div
                  key={p.page}
                  data-testid={`redaction-page-${p.page}`}
                  className="relative overflow-visible rounded-[0.25rem] bg-white"
                  style={{
                    width: p.width * SCALE,
                    height: p.height * SCALE,
                    cursor: addMode ? 'crosshair' : 'default',
                    touchAction: addMode ? 'none' : 'auto',
                    boxShadow: 'var(--pdf-shadow)',
                  }}
                  onPointerDown={(e) => onDown(e, p.page)}
                  onPointerMove={onMove}
                  onPointerUp={(e) => onUp(e, p)}
                >
                  <canvas
                    ref={(c) => {
                      if (c) canvases.current.set(p.page, c);
                      else canvases.current.delete(p.page);
                    }}
                    style={{ width: p.width * SCALE, height: p.height * SCALE }}
                  />
                  {boxes
                    .filter((b) => b.page === p.page)
                    .map((b) => (
                      <div
                        key={b.id}
                        data-testid="redaction-box"
                        data-reason={b.reason}
                        className="absolute rounded-[2px] bg-neutral-950/85 ring-1 ring-black/40"
                        style={{ left: b.x * SCALE, top: (p.height - b.y - b.h) * SCALE, width: b.w * SCALE, height: b.h * SCALE }}
                      >
                        <button
                          type="button"
                          aria-label="Remove box"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => setBoxes((bs) => bs.filter((x) => x.id !== b.id))}
                          className="absolute -top-2.5 -right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-700 text-white shadow ring-2 ring-white transition-[scale] duration-100 hover:bg-[#d70015] active:scale-90"
                        >
                          <Icon name="x" size={11} strokeWidth={2.6} />
                        </button>
                      </div>
                    ))}
                  {drag && drag.page === p.page && (
                    <div
                      className="pointer-events-none absolute rounded-[2px] bg-neutral-950/45 ring-2 ring-[#0071e3]"
                      style={{
                        left: Math.min(drag.x0, drag.x1) * SCALE,
                        top: Math.min(drag.y0, drag.y1) * SCALE,
                        width: Math.abs(drag.x1 - drag.x0) * SCALE,
                        height: Math.abs(drag.y1 - drag.y0) * SCALE,
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="material-thick sticky bottom-4 z-10 flex flex-col gap-3 rounded-[1.375rem] p-3 sm:flex-row sm:items-end sm:p-4">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="resume-label" className="field-label">
                Resume label
              </label>
              <input id="resume-label" value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} className="input" />
            </div>
            <button type="button" disabled={busy} onClick={upload} className="btn btn-primary">
              <Icon name="lock" size={17} />
              Confirm &amp; upload redacted copy
            </button>
          </div>
        </>
      )}
    </div>
  );
}
