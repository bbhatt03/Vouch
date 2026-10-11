import { describe, it, expect } from 'vitest';
import { maskPiiText } from '@/lib/redaction/text-mask';

describe('maskPiiText', () => {
  it('hides email, phone, linkedin, github and urls', () => {
    const { text, count } = maskPiiText(
      'Reach me at jordan.r@gmail.com or (415) 555-0134. linkedin.com/in/jordanr github.com/jr https://jordan.dev/about',
    );
    expect(text).not.toMatch(/jordan\.r@gmail|555-0134|linkedin\.com|github\.com|jordan\.dev/);
    expect(count).toBeGreaterThanOrEqual(5);
  });
  it('hides street addresses', () => {
    const { text, count } = maskPiiText('I live at 123 Main Street and study in Austin, TX 78701.');
    expect(text).not.toContain('123 Main Street');
    expect(text).not.toContain('78701');
    expect(count).toBeGreaterThanOrEqual(2);
  });
  it('hides the applicant name tokens case-insensitively', () => {
    const { text, count } = maskPiiText('Hi, I am Jordan Rivera. jordan here again, RIVERA.', 'Jordan Rivera');
    expect(text.toLowerCase()).not.toContain('jordan');
    expect(text.toLowerCase()).not.toContain('rivera');
    expect(count).toBe(4);
  });
  it('leaves ordinary text alone and is idempotent', () => {
    const plain = 'I led a team of 4 engineers and shipped a dashboard.';
    expect(maskPiiText(plain)).toEqual({ text: plain, count: 0 });
    const once = maskPiiText('mail me: a@b.co', 'Jo Doe').text;
    expect(maskPiiText(once, 'Jo Doe')).toEqual({ text: once, count: 0 });
  });
});
