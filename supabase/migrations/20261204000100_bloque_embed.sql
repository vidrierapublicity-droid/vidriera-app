-- Vidriera · Paquete 1: bloque "Video o música" (YouTube, Spotify, Vimeo)
--
-- La tabla de bloques solo aceptaba ciertos tipos. Esto agrega 'embed'.
-- Se puede ejecutar más de una vez sin problema.

do $$
declare
  c record;
begin
  -- Borra la restricción vieja del tipo, se llame como se llame
  for c in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.blocks'::regclass
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%type%'
      and pg_get_constraintdef(con.oid) ilike '%products%'
  loop
    execute format('alter table public.blocks drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.blocks
  add constraint blocks_type_check
  check (type in ('link', 'products', 'payment', 'form', 'social', 'text', 'embed'));
