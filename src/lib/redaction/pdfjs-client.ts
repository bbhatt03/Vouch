import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PageInfo, TextItem } from './types';

type PdfjsModule = typeof import('pdfjs-dist');
let mod: Promise<PdfjsModule> | null = null;

async function pdfjs(): Promise<PdfjsModule> {
  mod ??= import('pdfjs-dist').then((m) => {
    m.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    return m;
  });
  return mod;
}

export class PdfLoadError extends Error {
  constructor(public code: 'encrypted' | 'invalid') {
    super(code);
  }
}

export async function loadPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  const { getDocument } = await pdfjs();
  try {
    return await getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
  } catch (e) {
    const name = (e as { name?: string })?.name;
    throw new PdfLoadError(name === 'PasswordException' ? 'encrypted' : 'invalid');
  }
}

export async function extractTextItems(doc: PDFDocumentProxy): Promise<{ items: TextItem[]; pages: PageInfo[] }> {
  const items: TextItem[] = [];
  const pages: PageInfo[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: 1 });
    pages.push({ page: n, width: vp.width, height: vp.height });
    const content = await page.getTextContent();
    for (const it of content.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const t = it.transform as number[];
      const fontSize = Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]);
      items.push({ page: n, str: it.str, x: t[4], y: t[5], w: it.width, h: fontSize, fontSize });
    }
  }
  return { items, pages };
}

export async function renderPage(
  doc: PDFDocumentProxy,
  pageNo: number,
  canvas: HTMLCanvasElement,
  scale: number,
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNo);
  const vp = page.getViewport({ scale });
  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
  return { width: vp.width / scale, height: vp.height / scale };
}
