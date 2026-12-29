'use server'
import { revalidatePath } from 'next/cache'
import { getUser } from '@/lib/auth'
import { UUID_RE } from '@/lib/analytics'
import { DOMAIN_LIMIT, PENDING_TTL_MS, normalizeDomain } from '@/lib/domains'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { forgetDomain } from '@/lib/supabase/domain-lookup'
import { addDomain, checkDomain, removeDomain, vercelConfigured } from '@/lib/vercel-domains'
import type { ActionResult } from '@/components/action-form'

const expired: ActionResult = { ok: false, message: 'Tu sesión venció. Ingresá de nuevo.' }

type Ctx = { id: string; slug: string; account_id: string; plan: string; accountActive: boolean }

/** La página tiene que ser de la persona (la consulta corre con su sesión, así que la base lo decide). */
async function loadPage(pageId: string): Promise<Ctx | null> {
  if (!UUID_RE.test(pageId)) return null
  const supabase = await createClient()
  const { data } = await supabase.from('pages').select('id, slug, account_id, accounts(plan, status)').eq('id', pageId).maybeSingle()
  if (!data) return null
  const acc = (data as unknown as { accounts: { plan: string; status: string } | null }).accounts
  return { id: data.id, slug: data.slug, account_id: data.account_id, plan: acc?.plan ?? 'inicial', accountActive: acc?.status === 'activa' }
}

function refresh(ctx: Ctx, domain?: string) {
  if (domain) forgetDomain(domain)
  revalidatePath(`/panel/dominio/${ctx.id}`)
  revalidatePath('/panel')
  revalidatePath(`/${ctx.slug}`) // la página pública informa su dominio propio
}

export async function connectDomain(pageId: string, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await getUser())) return expired
  const ctx = await loadPage(pageId)
  if (!ctx) return { ok: false, message: 'No encontramos esa página en tu cuenta.' }
  if (!ctx.accountActive) return { ok: false, message: 'Tu cuenta está suspendida.' }
  if ((DOMAIN_LIMIT[ctx.plan] ?? 0) < 1) return { ok: false, message: 'El dominio propio es de los planes Pro y Negocio.' }
  if (!vercelConfigured()) return { ok: false, message: 'Esta función todavía no está activada en el servidor. Avisá al soporte.' }

  const own = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').hostname
  const check = normalizeDomain(String(fd.get('domain') ?? ''), own)
  if (!check.ok) return { ok: false, message: check.error }
  const domain = check.domain

  const admin = createAdminClient()
  const { data: mine } = await admin.from('custom_domains').select('domain').eq('page_id', ctx.id).maybeSingle()
  if (mine) return { ok: false, message: `Esta página ya tiene ${mine.domain}. Quitalo para conectar otro.` }

  const { count } = await admin.from('custom_domains').select('id', { count: 'exact', head: true }).eq('account_id', ctx.account_id)
  if ((count ?? 0) >= (DOMAIN_LIMIT[ctx.plan] ?? 0)) {
    return { ok: false, message: ctx.plan === 'pro' ? 'Tu plan Pro incluye un dominio propio. Con Negocio podés tener uno por página.' : 'Llegaste al máximo de dominios de tu plan.' }
  }

  // ¿Ya lo pidió alguien? Uno activo es de esa cuenta; uno pendiente viejo se puede pisar.
  const { data: taken } = await admin.from('custom_domains').select('id, account_id, status, created_at').eq('domain', domain).maybeSingle()
  if (taken) {
    const stale = taken.status === 'pendiente' && taken.account_id !== ctx.account_id && Date.now() - new Date(taken.created_at).getTime() > PENDING_TTL_MS
    if (!stale) return { ok: false, message: 'Ese dominio ya está en uso en Publi-City.' }
    await admin.from('custom_domains').delete().eq('id', taken.id)
  }

  const added = await addDomain(domain)
  if (!added.ok) return { ok: false, message: added.error }

  const { error } = await admin.from('custom_domains').insert({ page_id: ctx.id, account_id: ctx.account_id, domain })
  if (error) {
    return { ok: false, message: error.code === '23505' ? 'Ese dominio ya está en uso en Publi-City.' : 'No pudimos guardar el dominio. Probá de nuevo.' }
  }
  await runCheck(ctx, domain)
  refresh(ctx, domain)
  return { ok: true, message: 'Dominio agregado. Ahora configurá el DNS con los datos de abajo.' }
}

/** Consulta a Vercel y actualiza el estado guardado. */
async function runCheck(ctx: Ctx, domain: string): Promise<boolean> {
  const state = await checkDomain(domain)
  const admin = createAdminClient()
  await admin.from('custom_domains').update({
    status: state.active ? 'activo' : 'pendiente',
    last_error: state.active ? null : state.message,
    checked_at: new Date().toISOString(),
    ...(state.active ? { verified_at: new Date().toISOString() } : {}),
  }).eq('page_id', ctx.id).eq('domain', domain)
  return state.active
}

export async function recheckDomain(pageId: string, _prev: ActionResult, _fd: FormData): Promise<ActionResult> {
  if (!(await getUser())) return expired
  const ctx = await loadPage(pageId)
  if (!ctx) return { ok: false, message: 'No encontramos esa página en tu cuenta.' }
  if (!vercelConfigured()) return { ok: false, message: 'Esta función todavía no está activada en el servidor.' }
  const admin = createAdminClient()
  const { data: row } = await admin.from('custom_domains').select('domain').eq('page_id', ctx.id).maybeSingle()
  if (!row) return { ok: false, message: 'Esta página no tiene un dominio conectado.' }
  const active = await runCheck(ctx, row.domain)
  refresh(ctx, row.domain)
  return active
    ? { ok: true, message: '¡Listo! Tu dominio ya muestra tu página.' }
    : { ok: false, message: 'Todavía no vemos el DNS configurado. Los cambios pueden tardar desde minutos hasta unas horas.' }
}

export async function disconnectDomain(pageId: string, _prev: ActionResult, _fd: FormData): Promise<ActionResult> {
  if (!(await getUser())) return expired
  const ctx = await loadPage(pageId)
  if (!ctx) return { ok: false, message: 'No encontramos esa página en tu cuenta.' }
  const admin = createAdminClient()
  const { data: row } = await admin.from('custom_domains').select('domain').eq('page_id', ctx.id).maybeSingle()
  if (!row) return { ok: true, message: 'No había ningún dominio conectado.' }
  if (vercelConfigured()) await removeDomain(row.domain)
  await admin.from('custom_domains').delete().eq('page_id', ctx.id)
  refresh(ctx, row.domain)
  return { ok: true, message: 'Dominio quitado.' }
}
