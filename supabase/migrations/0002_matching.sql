create or replace function public.reviewer_active_count(p_reviewer uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.tickets where reviewer_id = p_reviewer and status = 'claimed'
$$;

create or replace function public.reviewer_eligible(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reviewer_profiles r
    where r.user_id = p_reviewer
      and r.status = 'active'
      and p_reviewer <> p_ticket.applicant_id
      and public.reviewer_active_count(p_reviewer) < r.max_slots
      and (p_ticket.company_id is null or r.company_id = p_ticket.company_id)
      and (p_ticket.direct_reviewer_id is null or p_ticket.direct_reviewer_id = p_reviewer)
  )
$$;

create or replace function public.sla_score(p_reviewer uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select 0.5 * (1 - least(public.reviewer_active_count(r.user_id)::numeric / r.max_slots, 1))
       + 0.5 * case when r.avg_turnaround_minutes is null then 0.5
              else greatest(0, least(1, 1 - r.avg_turnaround_minutes::numeric / 2880)) end
  from public.reviewer_profiles r where r.user_id = p_reviewer
$$;

create or replace function public.shares_role_tag(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from jsonb_object_keys(p_ticket.role_weights) k
    join public.reviewer_tags rt on rt.tag_id = k::uuid and rt.reviewer_id = p_reviewer)
$$;

create or replace function public.match_score(p_ticket public.tickets, p_reviewer uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select round((
      0.3 * (case when p_ticket.industry_tag_id is not null and exists (
               select 1 from public.reviewer_tags rt where rt.reviewer_id = p_reviewer and rt.tag_id = p_ticket.industry_tag_id)
             then 1 else 0 end)
    + 0.5 * coalesce((select sum(w.value::numeric / 100) from jsonb_each_text(p_ticket.role_weights) w
                      where exists (select 1 from public.reviewer_tags rt where rt.reviewer_id = p_reviewer and rt.tag_id = w.key::uuid)), 0)
    + 0.2 * coalesce(public.sla_score(p_reviewer), 0)
  )::numeric, 4)
$$;

create or replace function public.ticket_visible_to(p_ticket public.tickets, p_reviewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.reviewer_eligible(p_ticket, p_reviewer) and (
    p_ticket.mode = 'general' or p_ticket.direct_reviewer_id is not null
    or (public.shares_role_tag(p_ticket, p_reviewer) and public.match_score(p_ticket, p_reviewer) >= 0.5))
$$;

create or replace function public.reviewer_queue(p_reviewer uuid)
returns table (ticket_id uuid, mode public.feedback_mode, company_name text, industry_label text, role_weights jsonb,
               express boolean, has_cover_letter boolean, student_domain text, match_score numeric,
               hard_deadline timestamptz, express_deadline timestamptz, payout_cents int, is_direct boolean, is_v2 boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.mode, c.name, tg.label, t.role_weights, t.express, t.cover_letter_text is not null,
         case when p.student_verified_at is not null then p.student_domain end,
         public.match_score(t, p_reviewer), t.hard_deadline, t.express_deadline, t.reviewer_payout_cents,
         t.direct_reviewer_id is not null, t.parent_ticket_id is not null
  from public.tickets t
  join public.profiles p on p.id = t.applicant_id
  left join public.companies c on c.id = t.company_id
  left join public.tags tg on tg.id = t.industry_tag_id
  where t.status = 'queued' and public.ticket_visible_to(t, p_reviewer)
  order by t.express desc, t.hard_deadline asc
$$;

create or replace function public.claim_ticket(p_ticket uuid, p_reviewer uuid, p_now timestamptz default now()) returns boolean
language plpgsql security definer set search_path = public as $$
declare t public.tickets;
begin
  -- Lock the reviewer first (profile -> ticket) so concurrent claims cannot overrun max_slots.
  perform 1 from public.reviewer_profiles where user_id = p_reviewer for update;
  select * into t from public.tickets where id = p_ticket for update;
  if not found or t.status <> 'queued' then return false; end if;
  if not public.ticket_visible_to(t, p_reviewer) then return false; end if;
  update public.tickets
     set status = 'claimed', reviewer_id = p_reviewer, claimed_at = p_now,
         claim_expires_at = least(p_now + interval '12 hours', t.hard_deadline)
   where id = p_ticket;
  return true;
end $$;

create or replace function public.pick_auto_accept_reviewer(p_ticket uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select r.user_id
  from public.tickets t cross join public.reviewer_profiles r
  where t.id = p_ticket and t.status = 'queued' and r.auto_accept and public.ticket_visible_to(t, r.user_id)
  order by case when t.mode = 'general' and t.direct_reviewer_id is null then public.sla_score(r.user_id)
                else public.match_score(t, r.user_id) end desc, r.verified_at asc
  limit 1
$$;

create or replace function public.list_reviewer_cards(p_company uuid default null)
returns table (user_id uuid, alias text, company_name text, tags text[], avg_turnaround_minutes int)
language sql stable security definer set search_path = public as $$
  select r.user_id, r.alias, c.name,
         coalesce(array_agg(tg.label order by tg.kind, tg.label) filter (where tg.id is not null), '{}'),
         r.avg_turnaround_minutes
  from public.reviewer_profiles r
  join public.companies c on c.id = r.company_id
  left join public.reviewer_tags rt on rt.reviewer_id = r.user_id
  left join public.tags tg on tg.id = rt.tag_id
  where r.status = 'active' and (p_company is null or r.company_id = p_company) and r.user_id <> auth.uid()
  group by r.user_id, r.alias, c.name, r.avg_turnaround_minutes
  order by r.avg_turnaround_minutes nulls last, r.alias
$$;

revoke all on function public.reviewer_active_count(uuid), public.reviewer_eligible(public.tickets, uuid), public.sla_score(uuid),
  public.shares_role_tag(public.tickets, uuid), public.match_score(public.tickets, uuid), public.ticket_visible_to(public.tickets, uuid),
  public.reviewer_queue(uuid), public.claim_ticket(uuid, uuid, timestamptz), public.pick_auto_accept_reviewer(uuid)
  from public, anon, authenticated;
grant execute on function public.reviewer_queue(uuid), public.claim_ticket(uuid, uuid, timestamptz), public.pick_auto_accept_reviewer(uuid) to service_role;
revoke all on function public.list_reviewer_cards(uuid) from public, anon;
grant execute on function public.list_reviewer_cards(uuid) to authenticated, service_role;
