import 'server-only';
import nodemailer from 'nodemailer';
import { env } from '@/lib/env';

export async function sendMail(msg: { to: string; subject: string; text: string; html?: string }): Promise<void> {
  const smtp = env.smtp();
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass ?? '' } : undefined,
  });
  await transport.sendMail({ from: smtp.from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html });
}
