import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { inspectPdf, assertRedacted } from '@/server/pdf-inspect';
describe('inspectPdf', () => {
  it('detects text and metadata in the original fixture', async () => {
    const i = await inspectPdf(new Uint8Array(readFileSync('tests/fixtures/resume.pdf')));
    expect(i.pageCount).toBe(1); expect(i.textChars).toBeGreaterThan(50);
    expect(i.metadata.Author).toBe('Jordan Rivera');
    expect(assertRedacted(i)).toMatchObject({ ok: false, error: { code: 'has_text' } });
  });
  it('rejects >5 pages', async () => {
    const i = await inspectPdf(new Uint8Array(readFileSync('tests/fixtures/resume-6pages.pdf')));
    expect(assertRedacted(i)).toMatchObject({ ok: false, error: { code: 'too_many_pages' } });
  });
  it('throws on non-PDF input', async () => {
    await expect(inspectPdf(new Uint8Array(readFileSync('tests/fixtures/not-a-pdf.pdf')))).rejects.toThrow();
  });
});
