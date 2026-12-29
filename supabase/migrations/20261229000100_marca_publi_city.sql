-- Cambio de nombre: Vidriera → Publi-City.
-- Reserva los links que se confundirían con la marca (nadie puede registrar publi-city.com.ar/publi-city, etc.).
-- Idempotente: se puede correr más de una vez.
insert into public.reserved_slugs (slug) values
  ('publi-city'), ('publicity'), ('publi'), ('publicity-city'), ('publi-city-ar')
on conflict (slug) do nothing;
