'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { detectPii } from '@/lib/redaction/pii-detect';
import type { PageInfo, RedactionBox } from '@/lib/redaction/types';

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
    <div className="space-y-4">
      <p className="text-sm">Your original file never leaves this browser. Only the blacked-out copy is uploaded.</p>
      <div>
        <label htmlFor="resume-pdf" className="block text-sm font-medium">
          Resume PDF
        </label>
        <input id="resume-pdf" type="file" accept="application/pdf" onChange={onFile} className="mt-1 text-sm" />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {doc && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              aria-pressed={addMode}
              onClick={() => setAddMode((v) => !v)}
              className={`rounded border px-3 py-1 text-sm ${addMode ? 'bg-black text-white' : ''}`}
            >
              Add blackout box
            </button>
            <span data-testid="redaction-count" className="text-sm">
              {boxes.length} items redacted
            </span>
          </div>
          <div className="space-y-6">
            {pages.map((p) => (
              <div
                key={p.page}
                data-testid={`redaction-page-${p.page}`}
                className="relative border"
                style={{ width: p.width * SCALE, height: p.height * SCALE, cursor: addMode ? 'crosshair' : 'default', touchAction: addMode ? 'none' : 'auto' }}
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
                      className="absolute bg-black/70 outline outline-1 outline-red-500"
                      style={{ left: b.x * SCALE, top: (p.height - b.y - b.h) * SCALE, width: b.w * SCALE, height: b.h * SCALE }}
                    >
                      <button
                        type="button"
                        aria-label="Remove box"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setBoxes((bs) => bs.filter((x) => x.id !== b.id))}
                        className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-red-600 text-[10px] leading-4 text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                {drag && drag.page === p.page && (
                  <div
                    className="pointer-events-none absolute bg-black/40"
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
          <div>
            <label htmlFor="resume-label" className="block text-sm font-medium">
              Resume label
            </label>
            <input
              id="resume-label"
              value={label}
              maxLength={80}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 rounded border px-2 py-1 text-sm"
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={upload}
            className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Confirm &amp; upload redacted copy
          </button>
        </>
      )}
    </div>
  );
}
