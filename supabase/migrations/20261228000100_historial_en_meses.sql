-- Historial de estadísticas por plan, pensado en meses:
--   Inicial 1 mes (30 días) · Pro 6 meses (180 días) · Negocio 1 año (365 días).
-- page_stats ya recorta el período pedido a este tope, así que alcanza con cambiar plan_limits.

create or replace function public.plan_limits(p_plan text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_plan
    when 'inicial' then '{"pages": 1, "products": 5, "stats_days": 30}'::jsonb
    when 'pro'     then '{"pages": 3, "products": null, "stats_days": 180}'::jsonb
    when 'negocio' then '{"pages": 10, "products": null, "stats_days": 365}'::jsonb
    else '{"pages": 1, "products": 5, "stats_days": 30}'::jsonb
  end;
$$;

-- La limpieza tiene que conservar lo que el panel compara: 1 año contra el año anterior
-- necesita unos 730 días. Se guarda 800 por defecto y nunca menos de 365.
create or replace function public.purge_old_events(p_days int default 800)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_borrados bigint;
begin
  if p_days < 365 then
    raise exception 'p_days muy bajo: dejaría sin historial los períodos que muestra el panel.' using errcode = '22023';
  end if;
  delete from public.events where created_at < now() - make_interval(days => p_days);
  get diagnostics v_borrados = row_count;
  return v_borrados;
end $$;

revoke execute on function public.purge_old_events(int) from public, anon, authenticated;
grant execute on function public.purge_old_events(int) to service_role;
