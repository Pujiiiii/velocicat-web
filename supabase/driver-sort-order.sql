-- Afegeix la columna opcional `sort_order` a `drivers` per definir manualment
-- l'ordre d'aparició dels pilots a /pilots (1 = primer, 2 = segon...).
-- Els pilots sense posició (NULL) es mostraran després per ordre alfabètic.

alter table public.drivers
  add column if not exists sort_order integer;

comment on column public.drivers.sort_order is
  'Posició manual opcional a /pilots (1 = primer, 2 = segon...). Els pilots sense posició (NULL) es mostren després per ordre alfabètic.';
