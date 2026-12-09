-- CRM, RGPD i preparació per a sincronització amb Brevo
-- Segur d'executar múltiples vegades (idempotent) després de phase-2-hardening.sql,
-- contact-insert-hardening.sql i rental-modalities.sql.

-- 1. Ampliació de contact_messages amb camps de CRM i registre de consentiment RGPD
alter table public.contact_messages
  add column if not exists last_name text,
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists province text,
  add column if not exists privacy_accepted boolean not null default false,
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists consent_at timestamptz,
  add column if not exists consent_source text,
  add column if not exists brevo_synced boolean not null default false;

alter table public.contact_messages
  drop constraint if exists contact_messages_last_name_length,
  drop constraint if exists contact_messages_postal_code_length,
  drop constraint if exists contact_messages_city_length,
  drop constraint if exists contact_messages_province_length,
  drop constraint if exists contact_messages_consent_source_length;

alter table public.contact_messages
  add constraint contact_messages_last_name_length
    check (last_name is null or char_length(trim(last_name)) between 1 and 100),
  add constraint contact_messages_postal_code_length
    check (postal_code is null or char_length(trim(postal_code)) between 2 and 20),
  add constraint contact_messages_city_length
    check (city is null or char_length(trim(city)) between 2 and 100),
  add constraint contact_messages_province_length
    check (province is null or char_length(trim(province)) between 2 and 100),
  add constraint contact_messages_consent_source_length
    check (consent_source is null or char_length(trim(consent_source)) between 2 and 80);

-- Permisos estrictes d'inserció per a contact_messages (incloent nous camps CRM/RGPD)
revoke insert on table public.contact_messages from anon, authenticated;
grant insert (
  name,
  last_name,
  email,
  phone,
  postal_code,
  city,
  province,
  subject,
  message,
  privacy_accepted,
  marketing_opt_in,
  consent_at,
  consent_source
) on table public.contact_messages to anon, authenticated;

drop policy if exists "public contact insert" on public.contact_messages;
create policy "public contact insert"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (
    status = 'new'
    and privacy_accepted = true
    and char_length(trim(name)) between 2 and 100
    and (last_name is null or char_length(trim(last_name)) between 1 and 100)
    and (email is null or char_length(trim(email)) between 3 and 254)
    and (phone is null or char_length(trim(phone)) between 3 and 30)
    and (postal_code is null or char_length(trim(postal_code)) between 2 and 20)
    and (city is null or char_length(trim(city)) between 2 and 100)
    and (province is null or char_length(trim(province)) between 2 and 100)
    and char_length(trim(subject)) between 2 and 100
    and char_length(trim(message)) between 10 and 4000
    and (consent_source is null or char_length(trim(consent_source)) between 2 and 80)
  );

-- 2. Ampliació de customers amb camps de CRM i registre de consentiment RGPD
alter table public.customers
  add column if not exists last_name text,
  add column if not exists email text,
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists province text,
  add column if not exists privacy_accepted boolean not null default false,
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists consent_at timestamptz,
  add column if not exists consent_source text,
  add column if not exists brevo_synced boolean not null default false;

-- 3. Funció RPC ampliada per crear reserves amb dades CRM i consentiment RGPD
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
  v_rate numeric(10,2);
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

  select e.event_type,
         case when e.event_type = 'rally' then c.daily_rate else c.sprint_rate end
    into v_event_type, v_rate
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

  insert into public.event_bookings(event_id, car_id, customer_id, status, rental_rate)
  values (p_event_id, p_car_id, v_customer_id, 'pendent', v_rate)
  returning id into v_booking_id;

  return jsonb_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'customer_id', v_customer_id,
    'rental_rate', v_rate,
    'consent_at', v_now
  );
end;
$function$;

revoke all on function public.create_rally_booking_v2(text,text,text,text,text,text,text,bigint,bigint,boolean,boolean,text) from public;
grant execute on function public.create_rally_booking_v2(text,text,text,text,text,text,text,bigint,bigint,boolean,boolean,text) to anon, authenticated;
