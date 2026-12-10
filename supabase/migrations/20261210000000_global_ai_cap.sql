-- Global daily cap on AI calls, across all users (anonymous accounts are free to create,
-- so a per-user quota alone does not bound spend).
--
-- * ai_usage_global has RLS on and no policies: nobody but the service role can read or write it.
-- * take_ai_quota() takes one unit of the global cap and one unit of the user's quota in one
--   transaction, or neither. consume_ai_quota() stays for Edge Functions deployed before this.

create table public.ai_usage_global (
  day date primary key,
  calls integer not null default 0 check (calls >= 0)
);

alter table public.ai_usage_global enable row level security;
revoke all on table public.ai_usage_global from public, anon, authenticated;

-- Returns 'ok' when both units were taken, 'global' when today's cap for everyone is reached,
-- 'user' when this user's own limit for p_kind is reached. On refusal nothing changes.
-- A global limit of 0 or less turns AI off for everyone (kill switch).
create function public.take_ai_quota(p_user uuid, p_kind text, p_limit integer, p_global_limit integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_count integer;
begin
  if p_global_limit <= 0 then
    return 'global';
  end if;
  insert into public.ai_usage_global as g (day, calls)
  values (v_day, 1)
  on conflict (day) do update
    set calls = g.calls + 1
    where g.calls < p_global_limit
  returning calls into v_count;
  if v_count is null then
    return 'global';
  end if;

  if p_limit > 0 then
    insert into public.ai_usage as u (user_id, day, kind, count)
    values (p_user, v_day, p_kind, 1)
    on conflict (user_id, day, kind) do update
      set count = u.count + 1
      where u.count < p_limit
    returning count into v_count;
  else
    v_count := null;
  end if;
  if v_count is null then
    -- Give back the global unit: the call will not happen.
    update public.ai_usage_global set calls = calls - 1 where day = v_day;
    return 'user';
  end if;
  return 'ok';
end;
$$;

revoke execute on function public.take_ai_quota(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_ai_quota(uuid, text, integer, integer) to service_role;
