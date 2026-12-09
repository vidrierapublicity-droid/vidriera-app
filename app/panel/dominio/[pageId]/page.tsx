import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, CopyField, Submit } from '@/components/action-form'
import { Icon } from '@/components/icons'
import { UUID_RE } from '@/lib/analytics'
import { requireUser } from '@/lib/auth'
import { DOMAIN_LIMIT, dnsName, normalizeDomain } from '@/lib/domains'
import { publicHost } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { checkDomain, vercelConfigured, type DomainState } from '@/lib/vercel-domains'
import { connectDomain, disconnectDomain, recheckDomain } from '@/app/panel/dominio/actions'

export const metadata: Metadata = { title: 'Dominio propio' }
export const dynamic = 'force-dynamic'

type Row = { domain: string; status: string; last_error: string | null; checked_at: string | null }

export default async function DomainPage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params
  await requireUser(`/panel/dominio/${pageId}`)
  if (!UUID_RE.test(pageId)) notFound()

  const supabase = await createClient()
  const { data: meta } = await supabase.from('pages').select('id, slug, name, accounts(plan)').eq('id', pageId).maybeSingle()
  if (!meta) notFound()
  const plan = (meta as unknown as { accounts: { plan: string } | null }).accounts?.plan ?? 'inicial'
  const allowed = (DOMAIN_LIMIT[plan] ?? 0) > 0
  const { data: rowData } = await supabase.from('custom_domains').select('domain, status, last_error, checked_at').eq('page_id', pageId).maybeSingle()
  const row = rowData as Row | null

  const configured = vercelConfigured()
  // Mientras está pendiente mostramos los datos reales de DNS que pide Vercel.
  let state: DomainState | null = null
  if (row && row.status !== 'activo' && configured) state = await checkDomain(row.domain).catch(() => null)

  const title = meta.name || meta.slug
  const norm = row ? normalizeDomain(row.domain) : null
  const apex = norm?.ok ? norm.apex : false

  return (
    <>
      <div className="ph">
        <div>
          <p className="st-back"><Link href="/panel"><Icon name="back" /><span>Mis páginas</span></Link></p>
          <h1>Dominio propio</h1>
          <p className="ph-sub"><span>{title}</span><span className="mono">{publicHost()}/{meta.slug}</span></p>
        </div>
      </div>

      {!allowed ? (
        <section className="card pad stack dom-card">
          <h2 className="cc-title">Mostrá tu página en tu propio dominio</h2>
          <p className="cc-sub">Por ejemplo <b>www.micafe.com.ar</b> en lugar de {publicHost()}/{meta.slug}. Está disponible en los planes Pro y Negocio.</p>
        </section>
      ) : !row ? (
        <section className="card pad stack dom-card">
          <div>
            <h2 className="cc-title">Conectá tu dominio</h2>
            <p className="cc-sub">Necesitás tener un dominio comprado (en NIC Argentina, GoDaddy, Donweb, Hostinger…). Te recomendamos usar un subdominio como <b>www.</b> o <b>links.</b>: es lo más simple de configurar.</p>
          </div>
          {!configured ? <p className="notice notice-err">Esta función todavía no está activada en el servidor. Avisá al soporte.</p> : null}
          <ActionForm action={connectDomain.bind(null, pageId)} className="stack">
            <label className="field">
              <span className="label">Tu dominio</span>
              <input className="input" name="domain" placeholder="www.micafe.com.ar" maxLength={253} autoCapitalize="off" spellCheck={false} inputMode="url" required />
            </label>
            <div><Submit className="btn btn-primary" pendingText="Conectando…" disabled={!configured}>Conectar dominio</Submit></div>
          </ActionForm>
        </section>
      ) : row.status === 'activo' ? (
        <section className="card pad stack dom-card">
          <p className="dom-ok"><Icon name="check" /><span>Conectado y funcionando</span></p>
          <p className="dom-domain mono"><a href={`https://${row.domain}`} target="_blank" rel="noopener noreferrer">https://{row.domain}</a></p>
          <p className="cc-sub">Tu página se ve en este dominio, con el candado (HTTPS) incluido. El link {publicHost()}/{meta.slug} sigue funcionando. Los códigos QR y el botón de compartir usan tu dominio.</p>
          <ActionForm action={disconnectDomain.bind(null, pageId)} className="row">
            <Submit className="btn btn-sm" pendingText="Quitando…">Quitar dominio</Submit>
          </ActionForm>
        </section>
      ) : (
        <section className="card pad stack dom-card">
          <div>
            <p className="dom-wait"><Icon name="globe" /><span>Falta configurar el DNS</span></p>
            <h2 className="cc-title mono">{row.domain}</h2>
            <p className="cc-sub">Entrá al lugar donde compraste el dominio, buscá “DNS” o “Zona DNS” y creá {state?.verification.length ? 'estos registros' : 'este registro'}:</p>
          </div>
          <div className="dom-recs">
            {state?.verification.map((v, i) => (
              <div className="dom-rec" key={i}>
                <dl>
                  <div><dt>Tipo</dt><dd className="mono">{v.type}</dd></div>
                  <div><dt>Nombre</dt><dd className="mono">{dnsName(v.domain)}</dd></div>
                </dl>
                <CopyField value={v.value} label="Valor del registro TXT" />
              </div>
            ))}
            <div className="dom-rec">
              <dl>
                <div><dt>Tipo</dt><dd className="mono">{apex ? 'A' : 'CNAME'}</dd></div>
                <div><dt>Nombre</dt><dd className="mono">{dnsName(row.domain)}</dd></div>
              </dl>
              <CopyField value={apex ? (state?.ipv4 ?? '76.76.21.21') : (state?.cname ?? 'cname.vercel-dns.com')} label="Valor del registro" />
            </div>
          </div>
          <p className="hint">Si el nombre pide el dominio completo, usá <span className="mono">{row.domain}</span>. Los cambios de DNS pueden tardar desde unos minutos hasta unas horas. Si ya hay un registro viejo con ese nombre, reemplazalo.</p>
          {row.last_error ? <p className="notice">{row.last_error}</p> : null}
          <div className="row dom-actions">
            <ActionForm action={recheckDomain.bind(null, pageId)} className="row">
              <Submit className="btn btn-primary" pendingText="Revisando…">Revisar ahora</Submit>
            </ActionForm>
            <ActionForm action={disconnectDomain.bind(null, pageId)} className="row">
              <Submit className="btn btn-ghost" pendingText="Quitando…">Quitar dominio</Submit>
            </ActionForm>
          </div>
        </section>
      )}
    </>
  )
}
