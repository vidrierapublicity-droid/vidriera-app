'use client'
import type { ReactNode } from 'react'
import { Icon, LINK_ICONS } from '@/components/icons'
import { Check, Field, Fold, IconBtn, ImageField } from '@/components/editor/ui'
import { ILLUSTRATIONS, NETWORK_PLACEHOLDER, newProduct, move, toNumber, type EBlock, type EPaymentData, type EProduct } from '@/lib/editor'
import { illustrationSvg } from '@/lib/illustrations'
import { NETWORKS } from '@/lib/networks'
import { money } from '@/lib/format'
import { mediaUrl } from '@/lib/site'
import type { EmbedData, FormData_, LinkData, ProductsData, SocialData, TextData } from '@/lib/types'

type SetData<D> = (partial: Partial<D>) => void

export type BlockActions = {
  pageId: string
  /** Cuántos productos permite el plan (null = sin límite) y cuántos hay en esta página. */
  productLimit: number | null
  productCount: number
  open: Record<string, boolean>
  toggle: (id: string) => void
  /** Todas las acciones identifican bloques y productos por su `key` estable, no por su id. */
  setData: (blockKey: string, partial: object) => void
  setProducts: (blockKey: string, fn: (list: EProduct[]) => EProduct[]) => void
  patchProduct: (blockKey: string, productKey: string, partial: Partial<EProduct>) => void
  openMany: (ids: string[]) => void
}

/* ---------------- Link ---------------- */
function LinkFields({ pageId, data, set }: { pageId: string; data: LinkData; set: SetData<LinkData> }) {
  return (
    <div className="stack">
      <Field label="Título del botón">
        <input className="input" value={data.title ?? ''} maxLength={80} placeholder="Ej: Mi tienda online" onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Dirección (URL)" hint="Pegá el link completo, por ejemplo https://mitienda.com">
        <input className="input" value={data.url ?? ''} maxLength={500} inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://" onChange={(e) => set({ url: e.target.value })} />
      </Field>
      <ImageField
        pageId={pageId} path={data.image ?? null} label="Miniatura (opcional)" maxSide={256}
        onChange={(image) => set({ image })}
      />
      {!data.image ? (
        <Field label="Ícono (opcional)" hint="Se muestra a la izquierda del texto. Si subís una miniatura, se usa la miniatura.">
          <select className="select" value={data.icon ?? ''} onChange={(e) => set({ icon: e.target.value || null })}>
            <option value="">Sin ícono</option>
            {LINK_ICONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>
      ) : null}
      <Check checked={Boolean(data.featured)} onChange={(featured) => set({ featured })}>Destacar (botón de color con flecha)</Check>
    </div>
  )
}

/* ---------------- Video o música ---------------- */
function EmbedFields({ data, set }: { data: EmbedData; set: SetData<EmbedData> }) {
  return (
    <div className="stack">
      <Field label="Link de YouTube, Spotify o Vimeo" hint="Pegá la dirección del video, la canción, la playlist o el podcast, tal como la copiás del navegador.">
        <input className="input" value={data.url ?? ''} maxLength={500} inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set({ url: e.target.value })} />
      </Field>
      <Field label="Título (opcional)">
        <input className="input" value={data.title ?? ''} maxLength={80} placeholder="Ej: Mi último video" onChange={(e) => set({ title: e.target.value })} />
      </Field>
    </div>
  )
}

/* ---------------- Redes ---------------- */
function SocialFields({ data, set }: { data: SocialData; set: SetData<SocialData> }) {
  const items = data.items ?? []
  const update = (i: number, patch: Partial<{ net: string; handle: string }>) =>
    set({ items: items.map((it, j) => (j === i ? { ...it, ...patch } : it)) })
  return (
    <div className="stack">
      {items.map((it, i) => (
        <div className="ed-social" key={i}>
          <select className="select" aria-label="Red" value={it.net} onChange={(e) => update(i, { net: e.target.value })}>
            {Object.entries(NETWORKS).map(([key, n]) => <option key={key} value={key}>{n.label}</option>)}
          </select>
          <input
            className="input" aria-label={`Usuario de ${NETWORKS[it.net]?.label ?? 'la red'}`} value={it.handle} maxLength={120}
            autoCapitalize="off" spellCheck={false} placeholder={NETWORK_PLACEHOLDER[it.net] ?? 'usuario'} onChange={(e) => update(i, { handle: e.target.value })}
          />
          <IconBtn label="Quitar esta red" icon="trash" danger onClick={() => set({ items: items.filter((_, j) => j !== i) })} />
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-sm" onClick={() => set({ items: [...items, { net: 'instagram', handle: '' }] })}>
          <Icon name="plus" /><span>Agregar red</span>
        </button>
      </div>
    </div>
  )
}

/* ---------------- Texto ---------------- */
function TextFields({ data, set }: { data: TextData; set: SetData<TextData> }) {
  return (
    <div className="stack">
      <Field label="Título (opcional)">
        <input className="input" value={data.title ?? ''} maxLength={80} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Texto">
        <textarea className="textarea" rows={4} value={data.text ?? ''} maxLength={1000} onChange={(e) => set({ text: e.target.value })} />
      </Field>
    </div>
  )
}

/* ---------------- Formulario ---------------- */
const FORM_FIELDS: [keyof NonNullable<FormData_['fields']>, string][] = [
  ['name', 'Nombre'], ['email', 'Email'], ['whatsapp', 'WhatsApp'], ['message', 'Mensaje'],
]
function FormFields({ data, set }: { data: FormData_; set: SetData<FormData_> }) {
  const fields = data.fields ?? {}
  return (
    <div className="stack">
      <Field label="Título">
        <input className="input" value={data.title ?? ''} maxLength={80} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Descripción (opcional)">
        <input className="input" value={data.desc ?? ''} maxLength={160} onChange={(e) => set({ desc: e.target.value })} />
      </Field>
      <div className="field">
        <span className="label">Qué le pedís a la persona</span>
        <div className="ed-checks">
          {FORM_FIELDS.map(([key, label]) => (
            <label key={key} className="ed-check">
              <input type="checkbox" checked={Boolean(fields[key])} onChange={(e) => set({ fields: { ...fields, [key]: e.target.checked } })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <span className="hint">Los datos que te dejen aparecen en “Contactos recientes” del panel.</span>
      </div>
      <div className="grid-f">
        <Field label="Texto del botón">
          <input className="input" value={data.button ?? ''} maxLength={30} placeholder="Enviar" onChange={(e) => set({ button: e.target.value })} />
        </Field>
        <Field label="Mensaje al enviar">
          <input className="input" value={data.thanks ?? ''} maxLength={160} onChange={(e) => set({ thanks: e.target.value })} />
        </Field>
      </div>
    </div>
  )
}

/* ---------------- Cobro ---------------- */
function PaymentFields({ data, set }: { data: EPaymentData; set: SetData<EPaymentData> }) {
  const fixed = (data.mode ?? 'fixed') === 'fixed'
  return (
    <div className="stack">
      <Field label="Título">
        <input className="input" value={data.title ?? ''} maxLength={80} placeholder="Ej: Seña para reservar" onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Descripción (opcional)">
        <input className="input" value={data.desc ?? ''} maxLength={160} onChange={(e) => set({ desc: e.target.value })} />
      </Field>
      <div className="grid-f">
        <Field label="Monto">
          <select className="select" value={fixed ? 'fixed' : 'free'} onChange={(e) => set({ mode: e.target.value as 'fixed' | 'free' })}>
            <option value="fixed">Monto fijo</option>
            <option value="free">A elección de la persona</option>
          </select>
        </Field>
        {fixed ? (
          <Field label="Importe ($)">
            <input className="input" inputMode="decimal" value={data.amount ?? ''} maxLength={14} placeholder="0" onChange={(e) => set({ amount: e.target.value })} />
          </Field>
        ) : null}
      </div>
      <Field label="Texto del botón (opcional)" hint="El pago se coordina por WhatsApp. El cobro online con Mercado Pago llega más adelante.">
        <input className="input" value={data.button ?? ''} maxLength={30} placeholder="Pagar" onChange={(e) => set({ button: e.target.value })} />
      </Field>
    </div>
  )
}

/* ---------------- Productos ---------------- */
function Illustration({ p }: { p: EProduct }) {
  return <span className="ed-illo" dangerouslySetInnerHTML={{ __html: illustrationSvg(p.illustration?.kind, p.illustration?.color) }} />
}

function ProductFields({ pageId, p, patch }: { pageId: string; p: EProduct; patch: (partial: Partial<EProduct>) => void }) {
  const illo = p.illustration ?? { kind: 'bag', color: '#8DB6A4' }
  return (
    <div className="stack">
      <ImageField
        pageId={pageId} path={p.image_path} label="Foto del producto" onChange={(image_path) => patch({ image_path })}
        fallback={<Illustration p={p} />}
      />
      {!p.image_path ? (
        <div className="ed-illo-pick">
          <Field label="Dibujo mientras no haya foto">
            <select className="select" value={illo.kind ?? 'bag'} onChange={(e) => patch({ illustration: { ...illo, kind: e.target.value } })}>
              {ILLUSTRATIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </Field>
          <Field label="Color">
            <input className="ed-color" type="color" value={/^#[0-9a-fA-F]{6}$/.test(illo.color ?? '') ? illo.color : '#8DB6A4'} onChange={(e) => patch({ illustration: { ...illo, color: e.target.value } })} />
          </Field>
        </div>
      ) : null}
      <Field label="Nombre">
        <input className="input" value={p.name} maxLength={80} placeholder="Ej: Taza de cerámica" onChange={(e) => patch({ name: e.target.value })} />
      </Field>
      <div className="grid-f">
        <Field label="Precio ($)">
          <input className="input" inputMode="decimal" value={p.price} maxLength={14} placeholder="0" onChange={(e) => patch({ price: e.target.value })} />
        </Field>
        <Field label="Precio anterior ($)" hint="Opcional. Se muestra tachado, con el % de descuento.">
          <input className="input" inputMode="decimal" value={p.compare_at_price} maxLength={14} placeholder="—" onChange={(e) => patch({ compare_at_price: e.target.value })} />
        </Field>
      </div>
      <Field label="Stock" hint="Dejalo vacío si no querés limitar. En 0 aparece “Sin stock” y te pueden pedir aviso.">
        <input className="input" inputMode="numeric" value={p.stock} maxLength={6} placeholder="Sin límite" onChange={(e) => patch({ stock: e.target.value.replace(/[^\d]/g, '') })} />
      </Field>
      <Field label="Descripción (opcional)">
        <textarea className="textarea" rows={3} value={p.description} maxLength={500} onChange={(e) => patch({ description: e.target.value })} />
      </Field>
      <Check checked={p.active} onChange={(active) => patch({ active })}>Mostrar en mi página</Check>
    </div>
  )
}

function ProductsFields({ block, a }: { block: Extract<EBlock, { type: 'products' }>; a: BlockActions }) {
  const { data, products } = block
  const set: SetData<ProductsData> = (partial) => a.setData(block.key, partial)
  const atLimit = a.productLimit !== null && a.productCount >= a.productLimit
  return (
    <div className="stack">
      <div className="grid-f">
        <Field label="Título del bloque">
          <input className="input" value={data.title ?? ''} maxLength={60} placeholder="Productos" onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Cómo se ven">
          <select className="select" value={data.layout === 'list' ? 'list' : 'grid'} onChange={(e) => set({ layout: e.target.value as 'grid' | 'list' })}>
            <option value="grid">Cuadrícula (2 columnas)</option>
            <option value="list">Lista</option>
          </select>
        </Field>
      </div>

      <div className="ed-list">
        {products.map((p, i) => {
          const open = Boolean(a.open[p.key])
          const price = toNumber(p.price)
          return (
            <Fold
              key={p.key}
              open={open}
              onToggle={() => a.toggle(p.key)}
              off={!p.active}
              lead={<span className="ed-thumb"><ProductThumb p={p} /></span>}
              title={p.name.trim() || 'Producto sin nombre'}
              sub={`${money(price)}${p.active ? '' : ' · oculto'}`}
              actions={
                <>
                  <IconBtn label="Subir" icon="up" disabled={i === 0} onClick={() => a.setProducts(block.key, (l) => move(l, i, -1))} />
                  <IconBtn label="Bajar" icon="down" disabled={i === products.length - 1} onClick={() => a.setProducts(block.key, (l) => move(l, i, 1))} />
                  <IconBtn
                    label="Borrar producto" icon="trash" danger
                    onClick={() => { if (window.confirm(`¿Borrar «${p.name.trim() || 'este producto'}»?`)) a.setProducts(block.key, (l) => l.filter((x) => x.key !== p.key)) }}
                  />
                </>
              }
            >
              <ProductFields pageId={a.pageId} p={p} patch={(partial) => a.patchProduct(block.key, p.key, partial)} />
            </Fold>
          )
        })}
      </div>

      <div className="row">
        <button
          type="button" className="btn btn-sm" disabled={atLimit}
          onClick={() => {
            const np = newProduct()
            a.setProducts(block.key, (l) => [...l, np])
            a.openMany([np.key])
          }}
        >
          <Icon name="plus" /><span>Agregar producto</span>
        </button>
        {a.productLimit !== null ? (
          <span className="hint">{atLimit ? `Llegaste al máximo del plan Inicial (${a.productLimit}). Con Pro cargás todos los que quieras.` : `Usás ${a.productCount} de ${a.productLimit} productos del plan Inicial.`}</span>
        ) : null}
      </div>
    </div>
  )
}

/** Miniatura chica: la foto si hay, si no el dibujo. */
function ProductThumb({ p }: { p: EProduct }) {
  const url = mediaUrl(p.image_path)
  return url ? <img src={url} alt="" /> : <Illustration p={p} />
}

/* ---------------- Cuerpo de cada bloque ---------------- */
export function BlockBody({ block, a }: { block: EBlock; a: BlockActions }): ReactNode {
  switch (block.type) {
    case 'link': return <LinkFields pageId={a.pageId} data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'embed': return <EmbedFields data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'social': return <SocialFields data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'text': return <TextFields data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'form': return <FormFields data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'payment': return <PaymentFields data={block.data} set={(p) => a.setData(block.key, p)} />
    case 'products': return <ProductsFields block={block} a={a} />
  }
}
