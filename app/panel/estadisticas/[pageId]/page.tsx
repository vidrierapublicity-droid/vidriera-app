import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icons'
import { StatsDashboard } from '@/components/stats/dashboard'
import { UUID_RE } from '@/lib/analytics'
import { requireUser } from '@/lib/auth'
import { PLAN_LABEL, type PageStats } from '@/lib/types'
import { PERIODS, STATS_DAYS, blockLabel, pickDays, planFor } from '@/lib/stats'
import { publicHost, siteUrl } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Estadísticas' }
// Los números cambian con cada visita: nunca se guarda una copia.
export const dynamic = 'force-dynamic'

type PageMeta = { id: string; slug: string; name: string; accounts: { plan: string } | null }

export default async function StatsPage({
  params, searchParams,
}: { params: Promise<{ pageId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { pageId } = await params
  const sp = await searchParams
  await requireUser(`/panel/estadisticas/${pageId}`)
  if (!UUID_RE.test(pageId)) notFound()

  // Todo corre con la sesión de la persona: la base solo devuelve lo de su cuenta.
  const supabase = await createClient()
  const { data: meta } = await supabase.from('pages').select('id, slug, name, accounts(plan)').eq('id', pageId).maybeSingle()
  const page = meta as unknown as PageMeta | null
  if (!page) notFound()

  const plan = page.accounts?.plan ?? 'inicial'
  const maxDays = STATS_DAYS[plan] ?? 7
  const days = pickDays(sp.dias, plan)

  const [{ data: statsData }, { data: blocksData }, { data: productsData }] = await Promise.all([
    supabase.rpc('page_stats', { p_page: pageId, p_days: days }),
    supabase.from('blocks').select('id, type, data').eq('page_id', pageId),
    supabase.from('products').select('id, name').eq('page_id', pageId),
  ])
  const stats = (statsData as PageStats | null) ?? null
  if (!stats) notFound()

  const names = {
    blocks: Object.fromEntries(((blocksData ?? []) as { id: string; type: string; data: Record<string, unknown> }[]).map((b) => [b.id, blockLabel(b.type, b.data)])),
    products: Object.fromEntries(((productsData ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name])),
  }
  const title = page.name || page.slug

  return (
    <>
      <div className="ph">
        <div>
          <p className="st-back"><Link href="/panel"><Icon name="back" /><span>Mis páginas</span></Link></p>
          <h1>Estadísticas</h1>
          <p className="ph-sub"><span>{title}</span><span className="mono">{publicHost()}/{page.slug}</span></p>
        </div>
        <nav className="st-periods" aria-label="Período">
          {PERIODS.map((d) =>
            d <= maxDays ? (
              <Link key={d} href={`/panel/estadisticas/${pageId}?dias=${d}`} aria-current={d === days ? 'page' : undefined} className={d === days ? 'is-on' : ''}>
                {d === 365 ? '1 año' : `${d} días`}
              </Link>
            ) : (
              <span key={d} className="is-locked" aria-disabled="true" title={`Con el plan ${planFor(d)} podés ver ${d === 365 ? 'hasta 1 año' : `${d} días`} de historial`}>
                {d === 365 ? '1 año' : `${d} días`} <small>{planFor(d)}</small>
              </span>
            ),
          )}
        </nav>
      </div>

      <StatsDashboard stats={stats} title={title} slug={page.slug} url={`${siteUrl()}/${page.slug}`} names={names} />

      {maxDays < 365 ? (
        <p className="hint st-planhint">
          Tu plan {PLAN_LABEL[plan] ?? plan} guarda {maxDays} días de historial. {maxDays < 90 ? 'Pro llega a 90 días y Negocio a 1 año.' : 'Negocio llega a 1 año.'}
        </p>
      ) : null}
    </>
  )
}
