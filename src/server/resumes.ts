import 'server-only';
import { randomUUID } from 'node:crypto';
import { adminSupabase } from '@/lib/supabase/admin';
import { err, ok, type Result } from '@/lib/result';
import { assertRedacted, inspectPdf, type PdfInspection } from './pdf-inspect';

const MAX_BYTES = 10 * 1024 * 1024;
const BUCKET = 'resumes';

export async function saveRedactedResume(userId: string, bytes: Uint8Array, label: string): Promise<Result<{ id: string }>> {
  if (bytes.byteLength > MAX_BYTES) return err('too_large', 'PDF must be 10 MB or smaller');
  let info: PdfInspection;
  try {
    info = await inspectPdf(bytes);
  } catch {
    return err('invalid_pdf', "We couldn't read this PDF.");
  }
  const check = assertRedacted(info);
  if (!check.ok) return check;
  if (info.pageCount < 1) return err('invalid_pdf', "We couldn't read this PDF.");

  const db = adminSupabase();
  const path = `${userId}/${randomUUID()}.pdf`;
  const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: 'application/pdf', upsert: false });
  if (up.error) return err('internal', 'Could not store the resume.');
  const cleanLabel = label.trim().slice(0, 80) || 'Resume';
  const { data, error } = await db
    .from('resumes')
    .insert({ owner_id: userId, storage_path: path, page_count: info.pageCount, label: cleanLabel })
    .select('id')
    .single();
  if (error || !data) {
    await db.storage.from(BUCKET).remove([path]);
    return err('internal', 'Could not store the resume.');
  }
  return ok({ id: data.id });
}

export async function getResumeSignedUrl(userId: string, resumeId: string): Promise<Result<{ url: string }>> {
  const db = adminSupabase();
  const { data: resume } = await db.from('resumes').select('id,owner_id,storage_path').eq('id', resumeId).maybeSingle();
  if (!resume) return err('forbidden', 'Not allowed.');
  let allowed = resume.owner_id === userId;
  if (!allowed) {
    const { data: t } = await db
      .from('tickets')
      .select('id')
      .eq('resume_id', resumeId)
      .eq('reviewer_id', userId)
      .in('status', ['claimed', 'submitted', 'completed'])
      .limit(1);
    allowed = !!t && t.length > 0;
  }
  if (!allowed) return err('forbidden', 'Not allowed.');
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(resume.storage_path, 300);
  if (error || !data) return err('internal', 'Could not create a download link.');
  return ok({ url: data.signedUrl });
}

export async function listResumes(userId: string): Promise<{ id: string; label: string; pageCount: number; createdAt: string }[]> {
  const { data } = await adminSupabase()
    .from('resumes')
    .select('id,label,page_count,created_at')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });
  return (data ?? []).map((r) => ({ id: r.id, label: r.label, pageCount: r.page_count, createdAt: r.created_at }));
}
