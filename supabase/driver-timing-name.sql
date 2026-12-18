-- Nom alternatiu opcional per buscar el pilot a les taules de cronometratge (Rally LIVE / PDE-Racing)
-- sense canviar el nom públic que apareix a la targeta de /pilots (ex: "Nino Garcia" -> "Francisco Garcia").

alter table public.drivers
  add column if not exists timing_name text;

alter table public.drivers
  drop constraint if exists drivers_timing_name_length;

alter table public.drivers
  add constraint drivers_timing_name_length
    check (timing_name is null or char_length(trim(timing_name)) between 2 and 120);

comment on column public.drivers.timing_name is
  'Nom oficial alternatiu per buscar el pilot a cronometratge (Rally LIVE) quan difereix del nom públic de la targeta.';
