create or replace function public.valid_role_weights(w jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(w) = 'object'
    and (select count(*) from jsonb_object_keys(w)) <= 3
    and not exists (
      select 1 from jsonb_each(w) e
      where e.key !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         or jsonb_typeof(e.value) <> 'number'
         or (e.value #>> '{}')::numeric not between 0 and 100)
$$;

alter table public.tickets add constraint role_weights_valid check (public.valid_role_weights(role_weights));
