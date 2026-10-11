import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createTransport } = vi.hoisted(() => ({ createTransport: vi.fn() }));
vi.mock('nodemailer', () => ({ default: { createTransport } }));

import { sendMail } from '@/server/mailer';

beforeEach(() => {
  createTransport.mockReset();
  createTransport.mockReturnValue({ sendMail: vi.fn(async () => undefined) });
  vi.stubEnv('SMTP_HOST', 'smtp.example.test');
  vi.stubEnv('MAIL_FROM', 'CampusCue <no-reply@example.test>');
});

describe('mailer TLS', () => {
  it('uses implicit TLS only on port 465', async () => {
    vi.stubEnv('SMTP_PORT', '465');
    await sendMail({ to: 'a@b.test', subject: 's', text: 't' });
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 465, secure: true }));
    vi.stubEnv('SMTP_PORT', '587');
    await sendMail({ to: 'a@b.test', subject: 's', text: 't' });
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 587, secure: false }));
  });
});
