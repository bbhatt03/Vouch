import { createHash, randomBytes, randomInt } from 'node:crypto';
import { env } from '@/lib/env';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}
export function hashEmail(email: string): string {
  return sha256Hex(env.hashPepper() + email.trim().toLowerCase());
}
export function hashCode(code: string): string {
  return sha256Hex(env.hashPepper() + 'code:' + code);
}
export function generateOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}
export function generateToken(bytes = 16): string {
  return randomBytes(bytes).toString('hex');
}
