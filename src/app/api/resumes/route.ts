import { NextResponse } from 'next/server';
import { getUser } from '@/server/auth';
import { saveRedactedResume } from '@/server/resumes';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: 'unauthorized', message: 'Please log in.' } }, { status: 401 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: { code: 'invalid_pdf', message: 'Invalid upload.' } }, { status: 400 });
  }
  const file = form.get('file');
  const label = form.get('label');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: { code: 'invalid_pdf', message: 'Missing file.' } }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await saveRedactedResume(user.id, bytes, typeof label === 'string' ? label : 'Resume');
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
