import { PDFDocument } from 'pdf-lib';

/** One rasterized page; width/height are in PDF points. */
export type RasterPage = { jpeg: Uint8Array; width: number; height: number };

/** Builds an image-only PDF (no text layer, no Info metadata) from rasterized pages. */
export async function buildRedactedPdf(pages: RasterPage[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  for (const { jpeg, width, height } of pages) {
    const img = await doc.embedJpg(jpeg);
    const page = doc.addPage([width, height]);
    page.drawImage(img, { x: 0, y: 0, width, height });
  }
  return doc.save({ useObjectStreams: true });
}
