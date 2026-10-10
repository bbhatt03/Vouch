create or replace function public.register_otp_attempt(p_id uuid) returns int
language sql security definer set search_path = public as $$
  update public.email_verifications set attempts = attempts + 1
  where id = p_id and consumed_at is null
  returning attempts;
$$;
revoke all on function public.register_otp_attempt(uuid) from public, anon, authenticated;
grant execute on function public.register_otp_attempt(uuid) to service_role;
