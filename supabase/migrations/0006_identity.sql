create or replace function public.get_counterpart_identity(p_connection uuid)
returns table (full_name text, email text, company_name text, student_domain text, counterpart_role text)
language plpgsql stable security definer set search_path = public as $$
declare c public.connections;
begin
  select * into c from public.connections where id = p_connection;
  if not found or c.status <> 'accepted' or auth.uid() not in (c.applicant_id, c.reviewer_id) then return; end if;
  if auth.uid() = c.applicant_id then
    return query select p.full_name, u.email::text, co.name, null::text, 'reviewer'::text
      from public.profiles p join auth.users u on u.id = p.id
      join public.reviewer_profiles r on r.user_id = p.id join public.companies co on co.id = r.company_id
      where p.id = c.reviewer_id;
  else
    return query select p.full_name, u.email::text, null::text,
      case when p.student_verified_at is not null then p.student_domain end, 'applicant'::text
      from public.profiles p join auth.users u on u.id = p.id where p.id = c.applicant_id;
  end if;
end $$;
revoke all on function public.get_counterpart_identity(uuid) from public, anon;
grant execute on function public.get_counterpart_identity(uuid) to authenticated;

alter publication supabase_realtime add table public.messages;
