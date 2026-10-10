import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createUser, admin } from './helpers';
import { saveRedactedResume, getResumeSignedUrl } from '@/server/resumes';
import { buildRedactedPdf } from '@/lib/redaction/burn';
import { JPEG_1PX } from '../unit/fixtures';

describe('resumes', () => {
  it('stores a redacted PDF and only the owner can get a URL', async () => {
    const a = await createUser(); const b = await createUser();
    const bytes = await buildRedactedPdf([{ jpeg: JPEG_1PX, width: 612, height: 792 }]);
    const r = await saveRedactedResume(a.id, bytes, 'SWE'); expect(r.ok).toBe(true);
    const id = (r as any).data.id; // eslint-disable-line @typescript-eslint/no-explicit-any -- narrowing Result in test
    expect((await getResumeSignedUrl(a.id, id)).ok).toBe(true);
    expect(await getResumeSignedUrl(b.id, id)).toMatchObject({ ok: false, error: { code: 'forbidden' } });
    const rows = await b.client.from('resumes').select('*'); expect(rows.data).toEqual([]);
  });
  it('rejects unredacted PDFs', async () => {
    const a = await createUser();
    const r = await saveRedactedResume(a.id, new Uint8Array(readFileSync('tests/fixtures/resume.pdf')), 'x');
    expect(r).toMatchObject({ ok: false, error: { code: 'has_text' } });
    const files = await admin().storage.from('resumes').list(a.id); expect(files.data ?? []).toEqual([]);
  });
});
