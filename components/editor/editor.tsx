'use client'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/icons'
import { PublicPage } from '@/components/public-page'
import { BlockBody, type BlockActions } from '@/components/editor/blocks'
import { DesignPanel, ProfilePanel, SettingsPanel } from '@/components/editor/panels'
import { Fold, IconBtn } from '@/components/editor/ui'
import { SchedulePanel } from '@/components/editor/schedule'
import { scheduleLabel, scheduleState } from '@/lib/schedule'
import { ShareButton } from '@/components/share'
import {
  BLOCK_META, BLOCK_TYPES, blockSummary, blockWarning, docFromApi, mapIds, move, newBlock, toPayload, toPublicData,
  type ApiDoc, type BlockType, type EBlock, type EDoc, type EProduct, type Plan,
} from '@/lib/editor'
import { publicHost, siteUrl } from '@/lib/site'

type Props = {
  pageId: string
  slug: string
  status: string
  plan: Plan
  /** La página o la cuenta está suspendida: se puede mirar pero no cambiar. */
  lockedReason: string | null
  initial: ApiDoc
}

type Tab = 'contenido' | 'diseno' | 'ajustes'
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'contenido', label: 'Contenido', icon: 'list' },
  { id: 'diseno', label: 'Diseño', icon: 'palette' },
  { id: 'ajustes', label: 'Ajustes', icon: 'sliders' },
]

const AUTOSAVE_MS = 1800
const PRODUCT_LIMIT: Record<Plan, number | null> = { inicial: 5, pro: null, negocio: null }

export function Editor({ pageId, slug, status, plan, lockedReason, initial }: Props) {
  const router = useRouter()
  const [firstDoc] = useState(() => docFromApi(initial))
  const [doc, setDoc] = useState<EDoc>(firstDoc)
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(toPayload(firstDoc)))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('contenido')
  const [view, setView] = useState<'editar' | 'vista'>('editar')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)

  const locked = Boolean(lockedReason)
  const docRef = useRef(doc)
  const busy = useRef(false)
  const failedKey = useRef('')
  useEffect(() => { docRef.current = doc }, [doc])

  const payloadKey = useMemo(() => JSON.stringify(toPayload(doc)), [doc])
  const dirty = payloadKey !== savedKey

  /* ---------- guardado ---------- */
  async function save(): Promise<boolean> {
    if (busy.current || locked) return false
    const snapshot = docRef.current
    const body = JSON.stringify(toPayload(snapshot))
    busy.current = true
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/editor/${pageId}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body })
      const json = (await res.json().catch(() => ({}))) as { error?: string; ids?: Record<string, string> }
      if (!res.ok) throw new Error(json.error || 'No pudimos guardar. Probá de nuevo.')
      const ids = json.ids ?? {}
      const hasIds = Object.keys(ids).length > 0
      // Los bloques y productos nuevos reciben su id definitivo; lo que se escribió mientras tanto se conserva.
      setSavedKey(JSON.stringify(toPayload(hasIds ? mapIds(snapshot, ids) : snapshot)))
      if (hasIds) setDoc((d) => mapIds(d, ids))
      failedKey.current = ''
      return true
    } catch (e) {
      failedKey.current = body
      setError(e instanceof Error ? e.message : 'No pudimos guardar. Probá de nuevo.')
      return false
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  // Guarda solo, un instante después de que dejás de escribir.
  useEffect(() => {
    if (!dirty || saving || locked) return
    if (failedKey.current === payloadKey) return
    const t = setTimeout(() => { void save() }, AUTOSAVE_MS)
    return () => clearTimeout(t)
  }, [dirty, saving, payloadKey, locked])

  // Si hay cambios sin guardar, el navegador avisa antes de cerrar la pestaña.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function goBack(e: MouseEvent<HTMLAnchorElement>) {
    if (!dirty) return
    e.preventDefault()
    if (busy.current) return
    failedKey.current = ''
    if (await save()) router.push('/panel')
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${siteUrl()}/${slug}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* si el navegador no deja copiar, queda el link a la vista */
    }
  }

  /* ---------- cambios sobre el documento (siempre con la versión más nueva) ---------- */
  const patchDoc = (partial: Partial<EDoc>) => setDoc((d) => ({ ...d, ...partial }))
  const setBlocks = (fn: (l: EBlock[]) => EBlock[]) => setDoc((d) => ({ ...d, blocks: fn(d.blocks) }))

  const productCount = doc.blocks.reduce((n, b) => n + (b.type === 'products' ? b.products.length : 0), 0)

  const actions: BlockActions = {
    pageId,
    productLimit: PRODUCT_LIMIT[plan],
    productCount,
    open,
    toggle: (id) => setOpen((o) => ({ ...o, [id]: !o[id] })),
    openMany: (ids) => setOpen((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [id, true])) })),
    setData: (blockKey, partial) =>
      setBlocks((l) => l.map((b) => (b.key === blockKey ? ({ ...b, data: { ...b.data, ...partial } } as EBlock) : b))),
    setProducts: (blockKey, fn) =>
      setBlocks((l) => l.map((b) => (b.key === blockKey && b.type === 'products' ? { ...b, products: fn(b.products) } : b))),
    patchProduct: (blockKey, productKey, partial) =>
      setBlocks((l) =>
        l.map((b) =>
          b.key === blockKey && b.type === 'products'
            ? { ...b, products: b.products.map((p: EProduct) => (p.key === productKey ? { ...p, ...partial } : p)) }
            : b,
        ),
      ),
  }

  function addBlock(type: BlockType) {
    const block = newBlock(type)
    setBlocks((l) => [...l, block])
    actions.openMany([block.key, ...(block.type === 'products' ? block.products.map((p) => p.key) : [])])
  }

  const publicData = useMemo(() => toPublicData(doc, { id: pageId, slug, plan }), [doc, pageId, slug, plan])

  const statusText = locked ? 'Solo lectura' : saving ? 'Guardando…' : error ? 'No se pudo guardar' : dirty ? 'Cambios sin guardar' : 'Todo guardado'
  const statusTone = locked ? '' : saving ? '' : error ? 'is-err' : dirty ? 'is-dirty' : 'is-ok'

  return (
    <div className="ed">
      <div className="ed-bar">
        <div className="ed-bar-l">
          <Link href="/panel" className="btn btn-sm btn-ghost" onClick={goBack}><Icon name="back" /><span>Mis páginas</span></Link>
          <div className="ed-bar-t">
            <b>{doc.name.trim() || slug}</b>
            <span className="mono muted">{publicHost()}/{slug}</span>
          </div>
        </div>
        <div className="ed-bar-r">
          <span className={`ed-status ${statusTone}`} role="status" aria-live="polite">
            {statusTone === 'is-ok' ? <Icon name="check" className="i" /> : null}
            {statusText}
          </span>
          <button type="button" className="btn btn-sm" onClick={copyLink}><Icon name="copy" /><span>{copied ? 'Copiado' : 'Copiar link'}</span></button>
          <ShareButton url={`${siteUrl()}/${slug}`} name={doc.name.trim() || slug} label="QR" />
          <a className="btn btn-sm" href={`/${slug}`} target="_blank" rel="noopener noreferrer"><Icon name="external" /><span>Ver página</span></a>
          <button type="button" className="btn btn-sm btn-primary" disabled={locked || saving || !dirty} onClick={() => { failedKey.current = ''; void save() }}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>

      {lockedReason ? <p className="notice notice-err">{lockedReason}</p> : null}
      {error ? <p className="notice notice-err" role="alert">{error}</p> : null}
      {status === 'borrador' ? (
        <p className="notice">Tu página está en borrador: todavía no la ve nadie. Para publicarla, activá “Página publicada” en <Link href="/panel" className="link">Mis páginas</Link>.</p>
      ) : null}

      <div className="ed-switch" role="group" aria-label="Qué querés ver">
        <button type="button" className="ed-seg-b" aria-pressed={view === 'editar'} onClick={() => setView('editar')}><Icon name="pencil" /><span>Editar</span></button>
        <button type="button" className="ed-seg-b" aria-pressed={view === 'vista'} onClick={() => setView('vista')}><Icon name="phone" /><span>Vista previa</span></button>
      </div>

      <div className="ed-grid" data-view={view}>
        <div className="ed-edit">
          <div className="ed-tabs" role="tablist" aria-label="Secciones del editor">
            {TABS.map((t) => (
              <button
                key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="ed-panel" className="ed-tab"
                onClick={() => setTab(t.id)}
              >
                <Icon name={t.icon} /><span>{t.label}</span>
              </button>
            ))}
          </div>

          <fieldset className="ed-fs" disabled={locked} id="ed-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'contenido' ? (
              <div className="stack">
                <ProfilePanel pageId={pageId} doc={doc} onChange={patchDoc} />

                <section className="stack" aria-label="Bloques">
                  <h2 className="sec-title" style={{ margin: '6px 2px 0' }}>Bloques de tu página</h2>
                  {doc.blocks.length === 0 ? (
                    <div className="card empty">
                      <h3>Tu página está vacía</h3>
                      <p>Sumá tu primer bloque con los botones de abajo: un link, tus redes o tus productos.</p>
                    </div>
                  ) : null}
                  <div className="ed-list">
                    {doc.blocks.map((b, i) => {
                      const meta = BLOCK_META[b.type]
                      const warn = blockWarning(b, doc.settings)
                      return (
                        <Fold
                          key={b.key}
                          open={Boolean(open[b.key])}
                          onToggle={() => actions.toggle(b.key)}
                          off={!b.visible || scheduleState(b.starts_at, b.ends_at) === 'waiting' || scheduleState(b.starts_at, b.ends_at) === 'ended'}
                          warn={warn}
                          lead={<span className="ed-ico"><Icon name={meta.icon} /></span>}
                          title={meta.label}
                          sub={`${blockSummary(b)}${b.visible ? '' : ' · oculto'}${scheduleLabel(b.starts_at, b.ends_at, doc.settings.timezone) ? ` · ${scheduleLabel(b.starts_at, b.ends_at, doc.settings.timezone)}` : ''}`}
                          actions={
                            <>
                              <IconBtn label={b.visible ? 'Ocultar bloque' : 'Mostrar bloque'} icon={b.visible ? 'eye' : 'eyeOff'} onClick={() => setBlocks((l) => l.map((x) => (x.key === b.key ? { ...x, visible: !x.visible } : x)))} />
                              <IconBtn label="Subir" icon="up" disabled={i === 0} onClick={() => setBlocks((l) => move(l, i, -1))} />
                              <IconBtn label="Bajar" icon="down" disabled={i === doc.blocks.length - 1} onClick={() => setBlocks((l) => move(l, i, 1))} />
                              <IconBtn
                                label="Borrar bloque" icon="trash" danger
                                onClick={() => { if (window.confirm(`¿Borrar este bloque (${meta.label.toLowerCase()})?${b.type === 'products' ? ' También se borran sus productos.' : ''}`)) setBlocks((l) => l.filter((x) => x.key !== b.key)) }}
                              />
                            </>
                          }
                        >
                          <BlockBody block={b} a={actions} />
                          <SchedulePanel
                            starts={b.starts_at} ends={b.ends_at} tz={doc.settings.timezone}
                            onChange={(next) => setBlocks((l) => l.map((x) => (x.key === b.key ? { ...x, ...next } : x)))}
                          />
                        </Fold>
                      )
                    })}
                  </div>

                  <div className="card pad stack">
                    <h3 className="cc-title">Agregar un bloque</h3>
                    <div className="ed-add">
                      {BLOCK_TYPES.map((type) => (
                        <button key={type} type="button" className="ed-add-b" onClick={() => addBlock(type)}>
                          <span className="ed-ico"><Icon name={BLOCK_META[type].icon} /></span>
                          <span className="ed-add-t"><b>{BLOCK_META[type].label}</b><span>{BLOCK_META[type].help}</span></span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            ) : null}

            {tab === 'diseno' ? <DesignPanel pageId={pageId} plan={plan} design={doc.design} onChange={(design) => patchDoc({ design })} /> : null}
            {tab === 'ajustes' ? (
              <SettingsPanel settings={doc.settings} plan={plan} onChange={(partial) => setDoc((d) => ({ ...d, settings: { ...d.settings, ...partial } }))} />
            ) : null}
          </fieldset>
        </div>

        <aside className="ed-prev" aria-label="Vista previa de tu página">
          <p className="ed-prev-h"><Icon name="phone" />Así se ve en el celular</p>
          <div className="ed-phone">
            <div className="ed-phone-in">
              <div inert>
                <PublicPage data={publicData} preview />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
