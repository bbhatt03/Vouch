import type { PDFDocumentProxy } from 'pdfjs-dist';
import { buildRedactedPdf, type RasterPage } from './burn';
import { renderPage } from './pdfjs-client';
import type { RedactionBox } from './types';

/** Renders every page, paints black boxes into the pixels, and builds an image-only PDF. */
export async function rasterizeAndBurn(doc: PDFDocumentProxy, boxes: RedactionBox[], scale = 2): Promise<Uint8Array> {
  const out: RasterPage[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const canvas = document.createElement('canvas');
    const { width, height } = await renderPage(doc, n, canvas, scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#000';
    for (const b of boxes.filter((x) => x.page === n)) {
      ctx.fillRect(b.x * scale, (height - b.y - b.h) * scale, b.w * scale, b.h * scale);
    }
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    if (!blob) throw new Error('Could not encode page');
    out.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width, height });
    canvas.width = 0;
    canvas.height = 0;
  }
  return buildRedactedPdf(out);
}
