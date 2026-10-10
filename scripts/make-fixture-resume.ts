import { PDFDocument, StandardFonts } from 'pdf-lib';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'tests/fixtures';

async function resume(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([612, 792]);
  const line = (text: string, y: number, size: number) => page.drawText(text, { x: 54, y, size, font });
  line('Jordan Rivera', 740, 22);
  line('jordan.rivera@stateu.edu | (555) 123-4567 | linkedin.com/in/jordanrivera | github.com/jrivera', 716, 10);
  line('123 Maple Street, Springfield, IL 62704', 702, 10);
  const rest = [
    'EXPERIENCE',
    'Software Engineer Intern, Capital One (Summer 2025)',
    '- Built a Go service handling 2M requests/day',
    '- Cut p99 latency 35% by adding Redis caching',
    'EDUCATION',
    'State University, B.S. Computer Science, 2027',
    'SKILLS',
    'Python, Go, TypeScript, PostgreSQL, Kubernetes',
  ];
  let y = 670;
  for (const t of rest) {
    line(t, y, /^[A-Z]+$/.test(t) ? 12 : 10);
    y -= 18;
  }
  doc.setTitle('Jordan Rivera Resume');
  doc.setAuthor('Jordan Rivera');
  return doc.save();
}

async function sixPages(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= 6; i++) doc.addPage([612, 792]).drawText(`Page ${i}`, { x: 54, y: 740, size: 14, font });
  return doc.save();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/resume.pdf`, await resume());
  writeFileSync(`${OUT}/resume-6pages.pdf`, await sixPages());
  writeFileSync(`${OUT}/not-a-pdf.pdf`, 'hello');
}
main();
