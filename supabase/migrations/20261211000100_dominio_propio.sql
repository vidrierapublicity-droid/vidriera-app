-- =====================================================================
-- Dominio propio (paquete 3): la página se muestra también en el dominio
-- de la persona (por ejemplo www.micafe.com.ar). El alta y la verificación
-- las hace el servidor con la API de Vercel; acá se guarda el estado.
-- =====================================================================

create table if not exists public.custom_domains (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null unique references public.pages (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  domain text not null unique
    check (char_length(domain) between 4 and 253
           and domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,24}$'),
  status text not null default 'pendiente' check (status in ('pendiente', 'activo')),
  last_error text,
  checked_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists custom_domains_account_idx on public.custom_domains (account_id);

alter table public.custom_domains enable row level security;

drop policy if exists "ver mis dominios" on public.custom_domains;
create policy "ver mis dominios" on public.custom_domains for select to authenticated
  using (public.is_member(account_id) or public.is_staff());

-- Solo el servidor (clave secreta) crea, cambia y borra dominios.
revoke all on public.custom_domains from anon, authenticated;
grant select on public.custom_domains to authenticated;

-- ¿A qué página pertenece este dominio? La usa el proxy del sitio.
create or replace function public.page_by_domain(p_domain text)
returns text language sql stable security definer set search_path = '' as $$
  select p.slug
  from public.custom_domains d
  join public.pages p on p.id = d.page_id
  join public.accounts a on a.id = p.account_id
  where d.domain = lower(p_domain) and d.status = 'activo'
    and p.status = 'publicada' and a.status = 'activa' and a.plan in ('pro', 'negocio');
$$;
revoke execute on function public.page_by_domain(text) from public;
grant execute on function public.page_by_domain(text) to anon, authenticated, service_role;

-- La página pública ahora informa su dominio propio (para links, QR y compartir)
create or replace function public.get_public_page(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'page', jsonb_build_object(
      'id', p.id, 'slug', p.slug, 'name', p.name, 'bio', p.bio, 'location', p.location,
      'avatar_path', p.avatar_path, 'design', p.design, 'settings', p.settings, 'plan', a.plan,
      -- Dominio propio activo (solo planes Pro y Negocio)
      'domain', (select d.domain from public.custom_domains d
                 where d.page_id = p.id and d.status = 'activo' and a.plan in ('pro', 'negocio'))),
    'blocks', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'type', b.type, 'data', b.data) order by b.position)
      from public.blocks b
      where b.page_id = p.id and b.visible
        and (b.starts_at is null or b.starts_at <= now())
        and (b.ends_at is null or b.ends_at >= now())), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'block_id', x.block_id, 'name', x.name, 'description', x.description,
        'price', x.price, 'compare_at_price', x.compare_at_price, 'stock', x.stock,
        'image_path', x.image_path, 'illustration', x.illustration) order by x.position)
      from public.products x
      where x.page_id = p.id and x.active), '[]'::jsonb),
    'integrations', jsonb_build_object(
      'mercadopago', coalesce(i.mercadopago_connected, false),
      'stripe', coalesce(i.stripe_connected, false),
      'transfer', coalesce(i.transfer_enabled and i.transfer_alias is not null, false),
      'whatsapp_orders', coalesce(i.whatsapp_orders, true),
      'meta_pixel_id', i.meta_pixel_id,
      'ga4_id', i.ga4_id))
  from public.pages p
  join public.accounts a on a.id = p.account_id
  left join public.integrations i on i.account_id = p.account_id
  where p.slug = lower(p_slug) and p.status = 'publicada' and a.status = 'activa';
$$;
grant execute on function public.get_public_page(text) to anon, authenticated;
