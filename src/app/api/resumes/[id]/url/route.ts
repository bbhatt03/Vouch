import { NextResponse } from 'next/server';
import { getUser } from '@/server/auth';
import { getResumeSignedUrl } from '@/server/resumes';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const r = await getResumeSignedUrl(user.id, id);
  if (!r.ok) return NextResponse.json({ error: r.error.code }, { status: r.error.code === 'forbidden' ? 403 : 500 });
  return NextResponse.json({ url: r.data.url });
}
