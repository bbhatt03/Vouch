import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { listResumes } from '@/server/resumes';
import { ViewResumeLink } from '@/components/ViewResumeLink';

export default async function ResumesPage() {
  const user = await requireUser();
  const resumes = await listResumes(user.id);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your resumes</h1>
        <Link href="/applicant/resumes/new" className="underline">
          Upload new resume
        </Link>
      </div>
      {resumes.length === 0 ? (
        <p className="text-sm">No resumes yet.</p>
      ) : (
        <ul className="space-y-2">
          {resumes.map((r) => (
            <li key={r.id} data-testid="resume-row" data-resume-id={r.id} className="flex items-center justify-between rounded border p-3">
              <span>
                <span className="font-medium">{r.label}</span>{' '}
                <span className="text-sm text-gray-600">
                  {r.pageCount} {r.pageCount === 1 ? 'page' : 'pages'} · {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </span>
              <ViewResumeLink id={r.id} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
