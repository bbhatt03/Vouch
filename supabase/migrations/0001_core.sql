create extension if not exists pgcrypto with schema extensions;

create type public.app_mode as enum ('applicant','reviewer');
create type public.tag_kind as enum ('industry','role');
create type public.verification_purpose as enum ('student','work');
create type public.verification_method as enum ('otp','inbound');
create type public.feedback_mode as enum ('general','specialized');
create type public.ticket_status as enum ('draft','pending_payment','queued','claimed','submitted','completed','refunded','cancelled');
create type public.payout_status as enum ('none','pending_payout','transferred');
create type public.reviewer_status as enum ('active','vacation');
create type public.connection_status as enum ('pending','accepted','declined');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  handle text not null unique,
  active_mode public.app_mode not null default 'applicant',
  student_verified_at timestamptz,
  student_domain text,
  student_email_hash text unique,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, handle)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          'user-' || substr(replace(new.id::text, '-', ''), 1, 8));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text not null unique
);
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  kind public.tag_kind not null
);

create table public.reviewer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id),
  work_email_hash text not null unique,
  alias text not null unique,
  verified_at timestamptz not null default now(),
  status public.reviewer_status not null default 'active',
  auto_accept boolean not null default false,
  max_slots int not null default 3 check (max_slots between 1 and 10),
  stripe_account_id text,
  payouts_enabled boolean not null default false,
  avg_turnaround_minutes int
);
create table public.reviewer_tags (
  reviewer_id uuid not null references public.reviewer_profiles(user_id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (reviewer_id, tag_id)
);

create table public.email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purpose public.verification_purpose not null,
  method public.verification_method not null,
  domain text,
  email_hash text,
  code_hash text,
  inbound_token text unique,
  expires_at timestamptz not null,
  attempts int not null default 0,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  page_count int not null check (page_count between 1 and 5),
  label text not null default 'Resume',
  created_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  resume_id uuid not null references public.resumes(id),
  parent_ticket_id uuid references public.tickets(id),
  mode public.feedback_mode not null,
  company_id uuid references public.companies(id),
  industry_tag_id uuid references public.tags(id),
  role_weights jsonb not null default '{}'::jsonb,
  direct_reviewer_id uuid references public.reviewer_profiles(user_id),
  express boolean not null default false,
  cover_letter_text text,
  v2_token boolean not null default false,
  v2_token_used boolean not null default false,
  status public.ticket_status not null default 'draft',
  reviewer_id uuid references public.reviewer_profiles(user_id),
  paid_at timestamptz,
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  express_deadline timestamptz,
  hard_deadline timestamptz,
  reassign_count int not null default 0,
  price_cents int not null default 0,
  platform_fee_cents int not null default 0,
  reviewer_payout_cents int not null default 0,
  deferred_payout_cents int not null default 0,
  refunded_cents int not null default 0,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  stripe_transfer_id text,
  payout_status public.payout_status not null default 'none',
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint specialized_needs_weights check (mode = 'general' or role_weights <> '{}'::jsonb)
);
create index tickets_status_idx on public.tickets(status);
create index tickets_reviewer_idx on public.tickets(reviewer_id);
create index tickets_applicant_idx on public.tickets(applicant_id);

create table public.review_pins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  page int not null check (page >= 1),
  x numeric not null check (x >= 0 and x <= 1),
  y numeric not null check (y >= 0 and y <= 1),
  note text not null check (char_length(note) between 1 and 500)
);
create table public.review_transcripts (
  ticket_id uuid primary key references public.tickets(id) on delete cascade,
  segments jsonb not null,
  speech_word_count int not null,
  typed_word_count int not null,
  speech_duration_ms int not null,
  final_text text not null
);
create table public.reviews (
  ticket_id uuid primary key references public.tickets(id) on delete cascade,
  summary text not null default '',
  high_potential boolean not null default false,
  submitted_at timestamptz not null default now()
);
create table public.connections (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.tickets(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  status public.connection_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_connection_idx on public.messages(connection_id, created_at);
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- RLS
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.tags enable row level security;
alter table public.reviewer_profiles enable row level security;
alter table public.reviewer_tags enable row level security;
alter table public.email_verifications enable row level security;
alter table public.resumes enable row level security;
alter table public.tickets enable row level security;
alter table public.review_pins enable row level security;
alter table public.review_transcripts enable row level security;
alter table public.reviews enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.stripe_events enable row level security;

create policy profiles_self_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (active_mode, full_name) on public.profiles to authenticated;

create policy companies_read on public.companies for select to anon, authenticated using (true);
create policy tags_read on public.tags for select to anon, authenticated using (true);

create policy reviewer_self_select on public.reviewer_profiles for select to authenticated using (user_id = auth.uid());
create policy reviewer_self_update on public.reviewer_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.reviewer_profiles from authenticated;
grant update (status, auto_accept) on public.reviewer_profiles to authenticated;

create policy reviewer_tags_self_select on public.reviewer_tags for select to authenticated using (reviewer_id = auth.uid());
create policy reviewer_tags_self_insert on public.reviewer_tags for insert to authenticated with check (reviewer_id = auth.uid());
create policy reviewer_tags_self_delete on public.reviewer_tags for delete to authenticated using (reviewer_id = auth.uid());

create policy resumes_owner_select on public.resumes for select to authenticated using (owner_id = auth.uid());

create policy tickets_party_select on public.tickets for select to authenticated
  using (applicant_id = auth.uid() or reviewer_id = auth.uid());

create policy pins_party_select on public.review_pins for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));
create policy transcripts_party_select on public.review_transcripts for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));
create policy reviews_party_select on public.reviews for select to authenticated using (
  exists (select 1 from public.tickets t where t.id = ticket_id and (t.applicant_id = auth.uid() or t.reviewer_id = auth.uid())));

create policy connections_party_select on public.connections for select to authenticated
  using (applicant_id = auth.uid() or reviewer_id = auth.uid());

create policy messages_party_select on public.messages for select to authenticated using (
  exists (select 1 from public.connections c where c.id = connection_id and c.status = 'accepted'
          and (c.applicant_id = auth.uid() or c.reviewer_id = auth.uid())));
create policy messages_party_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (select 1 from public.connections c where c.id = connection_id and c.status = 'accepted'
          and (c.applicant_id = auth.uid() or c.reviewer_id = auth.uid())));

-- Storage: private bucket, no policies (server issues signed URLs with service role)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;
