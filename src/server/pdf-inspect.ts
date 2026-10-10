import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { err, ok, type Result } from '@/lib/result';

export type PdfInspection = { pageCount: number; textChars: number; metadata: Record<string, string>; annotationCount: number };
export const METADATA_KEYS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'] as const;

/** Throws on unparseable or encrypted input; callers map that to `invalid_pdf`. */
export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspection> {
  const task = getDocument({
    data: bytes.slice(),
    useSystemFonts: false,
    disableFontFace: true,
    verbosity: 0,
  });
  const doc = await task.promise;
  try {
    let textChars = 0;
    let annotationCount = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      for (const item of content.items) if ('str' in item) textChars += item.str.trim().length;
      annotationCount += (await page.getAnnotations()).length;
    }
    const info = ((await doc.getMetadata()).info ?? {}) as Record<string, unknown>;
    const metadata: Record<string, string> = {};
    for (const k of METADATA_KEYS) {
      const v = info[k];
      if (typeof v === 'string' && v.trim() !== '') metadata[k] = v;
    }
    return { pageCount: doc.numPages, textChars, metadata, annotationCount };
  } finally {
    await task.destroy();
  }
}

export function assertRedacted(i: PdfInspection): Result<void> {
  if (i.pageCount > 5) return err('too_many_pages', 'PDF has more than 5 pages');
  if (i.textChars > 0) return err('has_text', 'PDF still contains extractable text');
  if (Object.keys(i.metadata).length > 0) return err('has_metadata', 'PDF still contains document metadata');
  if (i.annotationCount > 0) return err('has_annotations', 'PDF contains annotations');
  return ok(undefined);
}
