-- Elimina tots els camps de preus/tarifes de cessió a Supabase i actualitza
-- les funcions RPC de reserves perquè no facin referència a daily_rate, sprint_rate ni rental_rate.
-- IMPORTANT: Executa aquesta consulta al SQL Editor de Supabase DESPRÉS de desplegar el codi a Vercel.

-- 1. Actualitzar RPC principal de reserves (create_rally_booking_v2) sense preus
create or replace function public.create_rally_booking_v2(
  p_name text,
  p_last_name text,
  p_email text,
  p_phone text,
  p_postal_code text,
  p_city text,
  p_province text,
  p_event_id bigint,
  p_car_id bigint,
  p_privacy_accepted boolean,
  p_marketing_opt_in boolean default false,
  p_consent_source text default 'formulari_reserva'
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_customer_id bigint;
  v_booking_id bigint;
  v_event_type text;
  v_now timestamptz := now();
  v_full_name text;
begin
  if p_privacy_accepted is not true then
    raise exception 'Cal acceptar la política de privacitat per tramitar la sol·licitud';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 100 then
    raise exception 'Nom no vàlid';
  end if;
  if p_last_name is not null and (length(btrim(p_last_name)) < 1 or length(p_last_name) > 100) then
    raise exception 'Cognoms no vàlids';
  end if;
  if p_phone is null or length(btrim(p_phone)) < 3 or length(p_phone) > 30 then
    raise exception 'Telèfon no vàlid';
  end if;
  if p_email is not null and length(btrim(p_email)) > 0 and (length(btrim(p_email)) < 3 or length(p_email) > 254) then
    raise exception 'Correu electrònic no vàlid';
  end if;
  if p_event_id is null or p_car_id is null then
    raise exception 'Reserva incompleta';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_event_id::text || ':' || p_car_id::text, 0));

  select e.event_type
    into v_event_type
  from public.rally_events e
  join public.rally_cars c on c.id = p_car_id
  where e.id = p_event_id
    and p_car_id = any(coalesce(e.assigned_cars, '{}'::bigint[]))
    and c.status <> 'manteniment'
    and c.ownership <> 'particular'
    and ((e.event_type = 'rally' and c.rentable_rally)
      or (e.event_type in ('rally_sprint','pujada_costa') and c.rentable_sprint));

  if not found then
    raise exception 'El vehicle no està disponible per a aquesta modalitat';
  end if;
  if exists (
    select 1
    from public.event_bookings b
    where b.event_id = p_event_id
      and b.car_id = p_car_id
      and b.status in ('pendent', 'confirmada')
  ) then
    raise exception 'Aquest vehicle ja està reservat per aquest esdeveniment';
  end if;

  v_full_name := btrim(p_name) || case when p_last_name is not null and length(btrim(p_last_name)) > 0 then ' ' || btrim(p_last_name) else '' end;

  insert into public.customers(
    name,
    last_name,
    email,
    phone,
    postal_code,
    city,
    province,
    privacy_accepted,
    marketing_opt_in,
    consent_at,
    consent_source
  ) values (
    v_full_name,
    nullif(btrim(coalesce(p_last_name, '')), ''),
    nullif(btrim(coalesce(p_email, '')), ''),
    btrim(p_phone),
    nullif(btrim(coalesce(p_postal_code, '')), ''),
    nullif(btrim(coalesce(p_city, '')), ''),
    nullif(btrim(coalesce(p_province, '')), ''),
    true,
    coalesce(p_marketing_opt_in, false),
    v_now,
    coalesce(nullif(btrim(coalesce(p_consent_source, '')), ''), 'formulari_reserva')
  )
  returning id into v_customer_id;

  insert into public.event_bookings(event_id, car_id, customer_id, status)
  values (p_event_id, p_car_id, v_customer_id, 'pendent')
  returning id into v_booking_id;

  return jsonb_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'customer_id', v_customer_id,
    'consent_at', v_now
  );
end;
$function$;

revoke all on function public.create_rally_booking_v2(text,text,text,text,text,text,text,bigint,bigint,boolean,boolean,text) from public;
grant execute on function public.create_rally_booking_v2(text,text,text,text,text,text,text,bigint,bigint,boolean,boolean,text) to anon, authenticated;

-- 2. Actualitzar RPC de compatibilitat (create_rally_booking) sense preus
create or replace function public.create_rally_booking(
  p_name text, p_phone text, p_event_id bigint, p_car_id bigint
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_customer_id bigint;
  v_booking_id bigint;
  v_event_type text;
begin
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 120 then
    raise exception 'Nom no vàlid';
  end if;
  if p_phone is null or length(btrim(p_phone)) < 3 or length(p_phone) > 30 then
    raise exception 'Telèfon no vàlid';
  end if;
  if p_event_id is null or p_car_id is null then
    raise exception 'Reserva incompleta';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_event_id::text || ':' || p_car_id::text, 0));

  select e.event_type
    into v_event_type
  from public.rally_events e
  join public.rally_cars c on c.id = p_car_id
  where e.id = p_event_id
    and p_car_id = any(coalesce(e.assigned_cars, '{}'::bigint[]))
    and c.status <> 'manteniment'
    and c.ownership <> 'particular'
    and ((e.event_type = 'rally' and c.rentable_rally)
      or (e.event_type in ('rally_sprint','pujada_costa') and c.rentable_sprint));

  if not found then
    raise exception 'El vehicle no està disponible per a aquesta modalitat';
  end if;
  if exists (
    select 1
    from public.event_bookings b
    where b.event_id = p_event_id
      and b.car_id = p_car_id
      and b.status in ('pendent', 'confirmada')
  ) then
    raise exception 'Aquest vehicle ja està reservat per aquest esdeveniment';
  end if;

  insert into public.customers(name, phone)
  values (btrim(p_name), btrim(p_phone))
  returning id into v_customer_id;

  insert into public.event_bookings(event_id, car_id, customer_id, status)
  values (p_event_id, p_car_id, v_customer_id, 'pendent')
  returning id into v_booking_id;

  return jsonb_build_object('success', true, 'booking_id', v_booking_id);
end;
$function$;

revoke all on function public.create_rally_booking(text,text,bigint,bigint) from public;
grant execute on function public.create_rally_booking(text,text,bigint,bigint) to anon, authenticated;

-- 3. Eliminar restriccions i columnes de preus de rally_cars i event_bookings
alter table public.rally_cars
  drop constraint if exists rally_cars_daily_rate_check,
  drop constraint if exists rally_cars_sprint_rate_check,
  drop column if exists daily_rate,
  drop column if exists sprint_rate;

alter table public.event_bookings
  drop column if exists rental_rate;
