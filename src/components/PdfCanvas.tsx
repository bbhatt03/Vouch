'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

const SCALE = 1.5;

export type CanvasPin = { id: string; page: number; x: number; y: number; note?: string };
type PageDims = { page: number; width: number; height: number };

export function PdfCanvas({
  url,
  pins,
  onAddPin,
  activePinId,
  onSelectPin,
}: {
  url: string;
  pins: CanvasPin[];
  onAddPin?: (p: { page: number; x: number; y: number }) => void;
  activePinId?: string;
  onSelectPin?: (id: string) => void;
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PageDims[]>([]);
  const [error, setError] = useState<string | null>(null);
  const canvases = useRef(new Map<number, HTMLCanvasElement>());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error('fetch');
      const { loadPdf } = await import('@/lib/redaction/pdfjs-client');
      const loaded = await loadPdf(await res.arrayBuffer());
      const dims: PageDims[] = [];
      for (let n = 1; n <= loaded.numPages; n++) {
        const vp = (await loaded.getPage(n)).getViewport({ scale: 1 });
        dims.push({ page: n, width: vp.width, height: vp.height });
      }
      if (cancelled) return;
      setDoc(loaded);
      setPages(dims);
    })().catch(() => {
      if (!cancelled) setError("We couldn't load this resume. Refresh to try again.");
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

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
    })().catch(() => setError("We couldn't render this resume."));
    return () => {
      cancelled = true;
    };
  }, [doc, pages]);

  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>;
  if (pages.length === 0) return <p className="text-sm">Loading resume…</p>;

  return (
    <div className="flex flex-col gap-4">
      {pages.map((p) => (
        <div
          key={p.page}
          data-testid={`pdf-page-${p.page}`}
          className={`relative border bg-white ${onAddPin ? 'cursor-crosshair' : ''}`}
          // Size so a whole page fits in the viewport height (keeps every pin target on screen).
          style={{ aspectRatio: `${p.width} / ${p.height}`, width: `min(100%, 800px, max(320px, calc((100vh - 160px) * ${p.width / p.height})))` }}
          onClick={(e) => {
            if (!onAddPin) return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
            const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
            onAddPin({ page: p.page, x, y });
          }}
        >
          <canvas
            ref={(el) => {
              if (el) canvases.current.set(p.page, el);
              else canvases.current.delete(p.page);
            }}
            className="block h-full w-full"
          />
          {pins.map((pin, i) =>
            pin.page !== p.page ? null : (
              <button
                key={pin.id}
                type="button"
                data-testid="pin-marker"
                aria-label={`Pin ${i + 1}`}
                title={pin.note}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPin?.(pin.id);
                }}
                className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-bold text-white ${
                  pin.id === activePinId ? 'bg-red-600 ring-2 ring-red-300' : 'bg-blue-600'
                }`}
                style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
              >
                {i + 1}
              </button>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
