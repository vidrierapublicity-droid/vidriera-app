-- Cambio de nombre: Publi-City → Zocaly.
-- Reserva los links que se confundirían con la marca. Idempotente.
insert into public.reserved_slugs (slug) values
  ('zocaly'), ('zocali'), ('zocalo')
on conflict (slug) do nothing;
