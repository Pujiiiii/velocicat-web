-- Elimina la columna `number` (dorsal) de la taula `drivers`.
-- IMPORTANT: Executa aquesta consulta a Supabase SQL Editor DESPRÉS de desplegar el codi a Vercel.

alter table public.drivers
  drop column if exists number;
