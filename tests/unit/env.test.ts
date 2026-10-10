import { describe, it, expect, afterEach, vi } from 'vitest';
import { env } from '@/lib/env';

afterEach(() => vi.unstubAllEnvs());

describe('env', () => {
  it('throws Missing env X when a required var is empty', () => {
    vi.stubEnv('HASH_PEPPER', '');
    expect(() => env.hashPepper()).toThrow('Missing env HASH_PEPPER');
  });
  it('throws for empty NEXT_PUBLIC_SUPABASE_URL', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect(() => env.supabaseUrl()).toThrow('Missing env NEXT_PUBLIC_SUPABASE_URL');
  });
  it('supabaseUrl returns the current value lazily', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    expect(env.supabaseUrl()).toBe('http://127.0.0.1:54321');
  });
  it('paymentsProviderSetting is undefined when unset', () => {
    vi.stubEnv('PAYMENTS_PROVIDER', '');
    expect(env.paymentsProviderSetting()).toBeUndefined();
  });
  it('stripePublishableKey is optional', () => {
    vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', '');
    expect(env.stripePublishableKey()).toBeUndefined();
  });
});
