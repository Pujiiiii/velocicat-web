-- Reforç de seguretat 2026:
-- 1) Taula + RPC atòmica de rate limiting distribuït (només accessible per service_role)
-- 2) Revocació d'accés públic a funcions SECURITY DEFINER i insercions directes d'anon
--    per impedir que bots o scripts esquivin Next.js (/api/contact i /api/booking).

-- ============================================================================
-- FASE A (segura abans del desplegament)
-- ============================================================================

create table if not exists public.api_rate_limits (
  bucket text primary key,
  hits integer not null default 1,
  window_start timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.api_rate_limits enable row level security;

revoke all on table public.api_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.api_rate_limits to service_role;

create index if not exists api_rate_limits_updated_idx
  on public.api_rate_limits(updated_at);

create or replace function public.check_api_rate_limit(
  p_bucket text,
  p_max_hits integer,
  p_window_seconds integer
) returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(p_window_seconds, 1));
  v_hits integer;
  v_window_start timestamptz;
  v_retry integer;
begin
  if random() < 0.05 then
    delete from public.api_rate_limits
    where updated_at < v_now - interval '24 hours';
  end if;

  insert into public.api_rate_limits as rl (bucket, hits, window_start, updated_at)
  values (p_bucket, 1, v_now, v_now)
  on conflict (bucket) do update
  set
    hits = case
      when rl.window_start + v_window <= v_now then 1
      else rl.hits + 1
    end,
    window_start = case
      when rl.window_start + v_window <= v_now then v_now
      else rl.window_start
    end,
    updated_at = v_now
  returning rl.hits, rl.window_start into v_hits, v_window_start;

  if v_hits > p_max_hits then
    v_retry := greatest(1, ceil(extract(epoch from ((v_window_start + v_window) - v_now)))::integer);
    return query select false, 0, v_retry;
  else
    return query select true, greatest(0, p_max_hits - v_hits), 0;
  end if;
end;
$$;

revoke all on function public.check_api_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_api_rate_limit(text, integer, integer) to service_role;

revoke execute on function public.prevent_private_car_booking() from public, anon, authenticated;

-- ============================================================================
-- FASE B (executar un cop desplegades les rutes /api/contact i /api/booking amb service_role)
-- ============================================================================

drop policy if exists "public contact insert" on public.contact_messages;
revoke insert on table public.contact_messages from anon, authenticated;

revoke execute on function public.create_rally_booking_v2(
  text, text, text, text, text, text, text, bigint, bigint, boolean, boolean, text
) from public, anon, authenticated;
grant execute on function public.create_rally_booking_v2(
  text, text, text, text, text, text, text, bigint, bigint, boolean, boolean, text
) to service_role;

drop function if exists public.create_rally_booking(text, text, bigint, bigint);
