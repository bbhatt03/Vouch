-- Final review fixes: reassign exclusion, refund bookkeeping, payout claim time, claim deadline, identity.

alter table public.tickets
  add column released_reviewer_id uuid references public.reviewer_profiles(user_id),
  add column refund_pending_cents int not null default 0 check (refund_pending_cents >= 0),
  add column pending_refund_key text,
  add column stripe_refund_ids text[] not null default '{}',
  add column payout_claimed_at timestamptz;

-- The reviewer whose claim timed out must not get the ticket back (unless it is a direct/V2 ticket).
create or replace function public.ticket_visible_to(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.reviewer_eligible(p_ticket, p_reviewer)
    and (p_ticket.released_reviewer_id is distinct from p_reviewer or p_ticket.direct_reviewer_id is not null)
    and (
      p_ticket.mode = 'general' or p_ticket.direct_reviewer_id is not null
      or (public.shares_role_tag(p_ticket, p_reviewer) and public.match_score(p_ticket, p_reviewer) >= 0.5))
$$;

create or replace function public.claim_ticket(p_ticket uuid, p_reviewer uuid, p_now timestamptz default now()) returns boolean
language plpgsql security definer set search_path = public as $$
declare t public.tickets;
begin
  -- Lock the reviewer first (profile -> ticket) so concurrent claims cannot overrun max_slots.
  perform 1 from public.reviewer_profiles where user_id = p_reviewer for update;
  select * into t from public.tickets where id = p_ticket for update;
  if not found or t.status <> 'queued' then return false; end if;
  if t.hard_deadline is not null and p_now >= t.hard_deadline then return false; end if;
  if not public.ticket_visible_to(t, p_reviewer) then return false; end if;
  update public.tickets
     set status = 'claimed', reviewer_id = p_reviewer, claimed_at = p_now,
         claim_expires_at = least(p_now + interval '12 hours', t.hard_deadline)
   where id = p_ticket;
  return true;
end $$;

-- Applicants see the reviewer's full name and company only (spec section 10): no reviewer email.
create or replace function public.get_counterpart_identity(p_connection uuid)
returns table (full_name text, email text, company_name text, student_domain text, counterpart_role text)
language plpgsql stable security definer set search_path = public as $$
declare c public.connections;
begin
  select * into c from public.connections where id = p_connection;
  if not found or c.status <> 'accepted' or auth.uid() not in (c.applicant_id, c.reviewer_id) then return; end if;
  if auth.uid() = c.applicant_id then
    return query select p.full_name, null::text, co.name, null::text, 'reviewer'::text
      from public.profiles p
      join public.reviewer_profiles r on r.user_id = p.id join public.companies co on co.id = r.company_id
      where p.id = c.reviewer_id;
  else
    return query select p.full_name, u.email::text, null::text,
      case when p.student_verified_at is not null then p.student_domain end, 'applicant'::text
      from public.profiles p join auth.users u on u.id = p.id where p.id = c.applicant_id;
  end if;
end $$;
