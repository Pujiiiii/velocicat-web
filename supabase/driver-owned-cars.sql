-- Permet assignar múltiples vehicles en propietat a cada pilot/membre.
-- Idempotent: segur d'executar múltiples vegades.

alter table public.drivers
  add column if not exists owned_car_ids bigint[] not null default '{}'::bigint[];

-- Migra qualsevol vehicle ja assignat a car_id cap a owned_car_ids si encara no hi consta.
update public.drivers
set owned_car_ids = array[car_id]
where car_id is not null
  and coalesce(array_length(owned_car_ids, 1), 0) = 0;

comment on column public.drivers.owned_car_ids is
  'Llista d''IDs de vehicles (rally_cars) en propietat del pilot.';
