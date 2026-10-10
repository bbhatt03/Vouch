import { describe, it, expect } from 'vitest';
import { buildRedactedPdf } from '@/lib/redaction/burn';
import { inspectPdf, assertRedacted } from '@/server/pdf-inspect';
import { JPEG_1PX } from './fixtures';
describe('buildRedactedPdf', () => {
  it('produces image-only pages with no text and no metadata', async () => {
    const bytes = await buildRedactedPdf([{ jpeg: JPEG_1PX, width: 612, height: 792 }, { jpeg: JPEG_1PX, width: 612, height: 792 }]);
    const i = await inspectPdf(bytes);
    expect(i.pageCount).toBe(2);
    expect(assertRedacted(i)).toEqual({ ok: true, data: undefined });
  });
});
