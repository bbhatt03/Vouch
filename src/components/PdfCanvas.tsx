'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { AnimatePresence, motion } from 'motion/react';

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

  if (error)
    return (
      <p role="alert" className="notice notice-error">
        {error}
      </p>
    );
  if (pages.length === 0)
    return (
      <div className="mx-auto flex aspect-[8.5/11] w-full max-w-[34rem] items-center justify-center rounded-md bg-surface text-subhead text-label-2" style={{ boxShadow: 'var(--pdf-shadow)' }}>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-fill-strong border-t-accent-fill" aria-hidden="true" />
          Loading resume…
        </span>
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-5">
      {pages.map((p) => (
        <div
          key={p.page}
          data-testid={`pdf-page-${p.page}`}
          className={`relative rounded-[0.25rem] bg-white ${onAddPin ? 'cursor-crosshair' : ''}`}
          // Size so a whole page fits in the viewport height (keeps every pin target on screen).
          style={{
            aspectRatio: `${p.width} / ${p.height}`,
            width: `min(100%, 800px, max(320px, calc((100vh - 160px) * ${p.width / p.height})))`,
            boxShadow: 'var(--pdf-shadow)',
          }}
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
            className="block h-full w-full rounded-[0.25rem]"
          />
          <AnimatePresence>
            {pins.map((pin, i) =>
              pin.page !== p.page ? null : (
                <motion.button
                  key={pin.id}
                  type="button"
                  data-testid="pin-marker"
                  aria-label={`Pin ${i + 1}`}
                  title={pin.note}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPin?.(pin.id);
                  }}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: pin.id === activePinId ? 1.18 : 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  whileTap={{ scale: 0.9 }}
                  className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[0.75rem] font-bold text-white shadow-[0_0_0_2.5px_#fff,0_3px_10px_rgb(0_0_0/0.3)] ${
                    pin.id === activePinId ? 'z-10 bg-[#ff6a00]' : 'bg-[#0071e3]'
                  }`}
                  style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                >
                  {i + 1}
                </motion.button>
              ),
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
