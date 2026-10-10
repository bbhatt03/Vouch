// Lazy accessors (functions, not constants) so tests can set process.env at runtime.
function must(name: string, v: string | undefined): string {
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}
function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}
function opt(name: string): string | undefined {
  const v = process.env[name];
  return v ? v : undefined;
}

export const env = {
  appUrl: () => req('APP_URL'),
  hashPepper: () => req('HASH_PEPPER'),
  cronSecret: () => req('CRON_SECRET'),
  allowTestClock: () => process.env.ALLOW_TEST_CLOCK === '1',
  // NEXT_PUBLIC_* getters MUST use literal `process.env.NEXT_PUBLIC_X` access: Next.js only
  // inlines them into client bundles for static property access, not `process.env[name]`.
  supabaseUrl: () => must('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () => must('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  stripePublishableKey: (): string | undefined => process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || undefined,
  supabaseServiceKey: () => req('SUPABASE_SERVICE_ROLE_KEY'),
  smtp: () => ({
    host: req('SMTP_HOST'),
    port: Number(req('SMTP_PORT')),
    user: opt('SMTP_USER'),
    pass: opt('SMTP_PASS'),
    from: req('MAIL_FROM'),
  }),
  inboundDomain: () => req('INBOUND_EMAIL_DOMAIN'),
  inboundSecret: () => req('INBOUND_SECRET'),
  stripeSecretKey: (): string | undefined => opt('STRIPE_SECRET_KEY'),
  stripeWebhookSecret: () => req('STRIPE_WEBHOOK_SECRET'),
  paymentsProviderSetting: (): 'stripe' | 'fake' | undefined => {
    const v = opt('PAYMENTS_PROVIDER');
    return v === 'stripe' || v === 'fake' ? v : undefined;
  },
};
