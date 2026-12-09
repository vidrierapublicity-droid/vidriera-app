-- Vidriera · Paquete 2: estadísticas completas
--
-- Reemplaza page_stats con una versión que suma:
--   · contactos (toques en «Pedir por WhatsApp» y similares), también por día y por bloque;
--   · formularios recibidos por día;
--   · visitantes del período anterior (para comparar);
--   · detalle por producto (vistas, al carrito, contactos).
-- Todo lo que ya devolvía se mantiene igual, así que no rompe nada. Se puede ejecutar más de una vez.

-- Estadísticas de una página (dueños, miembros y staff)
create or replace function public.page_stats(p_page uuid, p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_tz text;
  v_plan text;
  v_days int;
  v_from timestamptz;
  v_prev timestamptz;
  v_result jsonb;
begin
  if not (public.can_edit_page(p_page) or public.is_staff()) then
    raise exception 'No tenés acceso a estas estadísticas.' using errcode = '42501';
  end if;
  select coalesce(nullif(p.settings ->> 'timezone', ''), 'America/Argentina/Buenos_Aires'), a.plan
    into v_tz, v_plan
  from public.pages p join public.accounts a on a.id = p.account_id
  where p.id = p_page;
  if v_plan is null then
    return null;
  end if;
  v_days := least(greatest(coalesce(p_days, 30), 1), coalesce((public.plan_limits(v_plan) ->> 'stats_days')::int, 365));
  v_from := (date_trunc('day', now() at time zone v_tz) - make_interval(days => v_days - 1)) at time zone v_tz;
  v_prev := v_from - make_interval(days => v_days);

  with ev as (
    select e.type, e.source, e.block_id, e.product_id, e.device, e.city, e.visitor_hash, e.created_at,
           (e.created_at at time zone v_tz) as local_ts
    from public.events e
    where e.page_id = p_page and e.created_at >= v_prev
  ),
  cur as (select * from ev where created_at >= v_from),
  prv as (select * from ev where created_at < v_from),
  ord as (
    select o.id, o.total, o.status, o.source, o.created_at, (o.created_at at time zone v_tz) as local_ts
    from public.orders o
    where o.page_id = p_page and o.created_at >= v_prev and o.status <> 'cancelado'
  ),
  ocur as (select * from ord where created_at >= v_from),
  oprv as (select * from ord where created_at < v_from),
  days as (
    select d::date as d
    from generate_series(date_trunc('day', v_from at time zone v_tz), date_trunc('day', now() at time zone v_tz), interval '1 day') as d
  )
  select jsonb_build_object(
    'days', v_days,
    'from', v_from,
    'timezone', v_tz,
    'totals', jsonb_build_object(
      'visits', (select count(*) from cur where type = 'page_view'),
      'visitors', (select count(distinct visitor_hash) from cur where type = 'page_view'),
      'clicks', (select count(*) from cur where type in ('click', 'view_item')),
      'contacts', (select count(*) from cur where type = 'contact'),
      'orders', (select count(*) from ocur),
      'revenue', (select coalesce(sum(total), 0) from ocur where status in ('pagado', 'entregado')),
      'leads', (select count(*) from public.leads l where l.page_id = p_page and l.created_at >= v_from)),
    'previous', jsonb_build_object(
      'visits', (select count(*) from prv where type = 'page_view'),
      'visitors', (select count(distinct visitor_hash) from prv where type = 'page_view'),
      'clicks', (select count(*) from prv where type in ('click', 'view_item')),
      'contacts', (select count(*) from prv where type = 'contact'),
      'orders', (select count(*) from oprv),
      'revenue', (select coalesce(sum(total), 0) from oprv where status in ('pagado', 'entregado')),
      'leads', (select count(*) from public.leads l where l.page_id = p_page and l.created_at >= v_prev and l.created_at < v_from)),
    'by_day', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', days.d,
        'visits', coalesce(e.visits, 0), 'clicks', coalesce(e.clicks, 0), 'contacts', coalesce(e.contacts, 0),
        'leads', coalesce(l.leads, 0),
        'orders', coalesce(o.orders, 0), 'revenue', coalesce(o.revenue, 0)) order by days.d), '[]'::jsonb)
      from days
      left join (
        select local_ts::date as d,
               count(*) filter (where type = 'page_view') as visits,
               count(*) filter (where type in ('click', 'view_item')) as clicks,
               count(*) filter (where type = 'contact') as contacts
        from cur group by 1) e on e.d = days.d
      left join (
        select (l.created_at at time zone v_tz)::date as d, count(*) as leads
        from public.leads l where l.page_id = p_page and l.created_at >= v_from group by 1) l on l.d = days.d
      left join (
        select local_ts::date as d, count(*) as orders,
               coalesce(sum(total) filter (where status in ('pagado', 'entregado')), 0) as revenue
        from ocur group by 1) o on o.d = days.d),
    'by_source', (
      select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'visits', s.visits,
                                                   'orders', coalesce(o.orders, 0), 'revenue', coalesce(o.revenue, 0))
                                order by s.visits desc), '[]'::jsonb)
      from (select source, count(*) as visits from cur where type = 'page_view' group by source) s
      left join (select source, count(*) as orders,
                        coalesce(sum(total) filter (where status in ('pagado', 'entregado')), 0) as revenue
                 from ocur group by source) o on o.source = s.source),
    'by_block', (
      select coalesce(jsonb_agg(jsonb_build_object('block_id', t.block_id, 'clicks', t.clicks, 'contacts', t.contacts)
                                order by t.clicks + t.contacts desc), '[]'::jsonb)
      from (select block_id,
                   count(*) filter (where type in ('click', 'view_item')) as clicks,
                   count(*) filter (where type = 'contact') as contacts
            from cur
            where type in ('click', 'view_item', 'contact') and block_id is not null group by block_id) t),
    'by_product', (
      select coalesce(jsonb_agg(jsonb_build_object('product_id', t.product_id, 'views', t.views, 'carts', t.carts,
                                                   'contacts', t.contacts)
                                order by t.contacts + t.carts + t.views desc), '[]'::jsonb)
      from (select product_id,
                   count(*) filter (where type = 'view_item') as views,
                   count(*) filter (where type = 'add_to_cart') as carts,
                   count(*) filter (where type = 'contact') as contacts
            from cur
            where product_id is not null and type in ('view_item', 'add_to_cart', 'contact')
            group by product_id
            order by count(*) desc limit 10) t),
    'funnel', jsonb_build_object(
      'visits', (select count(*) from cur where type = 'page_view'),
      'view_item', (select count(*) from cur where type = 'view_item'),
      'add_to_cart', (select count(*) from cur where type = 'add_to_cart'),
      'begin_checkout', (select count(*) from cur where type = 'begin_checkout'),
      'purchases', (select count(*) from ocur where exists (
        select 1 from public.order_items i where i.order_id = ocur.id and i.kind = 'producto'))),
    'heat', (
      select coalesce(jsonb_agg(jsonb_build_object('dow', t.dow, 'hour', t.hr, 'visits', t.n)), '[]'::jsonb)
      from (select extract(isodow from local_ts)::int as dow, extract(hour from local_ts)::int as hr, count(*) as n
            from cur where type = 'page_view' group by 1, 2) t),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('device', t.device, 'visits', t.n) order by t.n desc), '[]'::jsonb)
      from (select coalesce(device, 'celular') as device, count(*) as n from cur where type = 'page_view' group by 1) t),
    'cities', (
      select coalesce(jsonb_agg(jsonb_build_object('city', t.city, 'visits', t.n) order by t.n desc), '[]'::jsonb)
      from (select city, count(*) as n from cur where type = 'page_view' and city is not null
            group by city order by count(*) desc limit 8) t)
  ) into v_result;
  return v_result;
end $$;
