import { requireUser } from '@/server/auth';
import { listResumes } from '@/server/resumes';
import { ViewResumeLink } from '@/components/ViewResumeLink';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { EmptyState, IconTile, Page, PageHeader } from '@/components/ui/Layout';

export default async function ResumesPage() {
  const user = await requireUser();
  const resumes = await listResumes(user.id);
  return (
    <Page>
      <PageHeader
        title="Your resumes"
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <Icon name="lock" size={15} className="text-success" />
            Only redacted copies are stored. Originals never leave your browser.
          </span>
        }
        actions={
          <ButtonLink href="/applicant/resumes/new">
            <Icon name="upload" size={18} />
            Upload new resume
          </ButtonLink>
        }
      />
      {resumes.length === 0 ? (
        <EmptyState icon="doc" title="No resumes yet">
          Upload a PDF and we&apos;ll black out your personal details before anything is saved.
        </EmptyState>
      ) : (
        <ul className="list-group" style={{ ['--inset' as string]: '4.25rem' }}>
          {resumes.map((r) => (
            <li key={r.id} data-testid="resume-row" data-resume-id={r.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5">
              <IconTile name="doc" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-headline text-label">{r.label}</span>
                <span className="text-footnote text-label-2">
                  {r.pageCount} {r.pageCount === 1 ? 'page' : 'pages'} · {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </span>
              <span className="text-subhead">
                <ViewResumeLink id={r.id} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
