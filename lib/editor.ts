// Lógica del editor visual, sin React: tipos del documento, conversión desde
// y hacia la API (/api/editor/[pageId]), valores por defecto y avisos.
import { safeUrl, NETWORKS } from '@/lib/networks'
import { parseEmbed } from '@/lib/embeds'
import type {
  Design, EmbedData, FormData_, LinkData, PageSettings, PaymentData, ProductsData, PublicBlock, PublicPageData,
  PublicProduct, SocialData, TextData,
} from '@/lib/types'

export type BlockType = 'link' | 'social' | 'products' | 'payment' | 'form' | 'text' | 'embed'
export type Plan = 'inicial' | 'pro' | 'negocio'

export type EProduct = {
  id: string
  /** Identificador estable solo para la pantalla: no cambia cuando el servidor le da su id definitivo. */
  key: string
  name: string
  description: string
  // Los números se editan como texto para poder escribir "12," sin que el campo se rompa.
  price: string
  compare_at_price: string
  stock: string
  image_path: string | null
  illustration: { kind?: string; color?: string } | null
  active: boolean
}

export type EPaymentData = Omit<PaymentData, 'amount'> & { amount?: string }

type EBase = { id: string; key: string; visible: boolean; starts_at: string | null; ends_at: string | null }
export type EBlock = EBase &
  (
    | { type: 'link'; data: LinkData }
    | { type: 'social'; data: SocialData }
    | { type: 'products'; data: ProductsData; products: EProduct[] }
    | { type: 'payment'; data: EPaymentData }
    | { type: 'form'; data: FormData_ }
    | { type: 'text'; data: TextData }
    | { type: 'embed'; data: EmbedData }
  )

export type EDoc = {
  name: string
  bio: string
  location: string
  avatar_path: string | null
  design: Design
  settings: PageSettings
  blocks: EBlock[]
}

/** Lo que devuelve get_page_doc (ver supabase/migrations). */
export type ApiDoc = {
  id: string
  slug: string
  name: string | null
  bio: string | null
  location: string | null
  avatar_path: string | null
  design: Design | null
  settings: PageSettings | null
  status: string
  blocks: {
    id: string
    type: string
    visible: boolean | null
    data: unknown
    starts_at: string | null
    ends_at: string | null
    products?: {
      id: string
      name: string | null
      description: string | null
      price: number | string | null
      compare_at_price: number | string | null
      stock: number | null
      image_path: string | null
      illustration: { kind?: string; color?: string } | null
      active: boolean | null
    }[] | null
  }[]
}

export const BLOCK_META: Record<BlockType, { label: string; icon: string; help: string }> = {
  link: { label: 'Link', icon: 'link', help: 'Un botón que lleva a cualquier dirección web.' },
  social: { label: 'Redes', icon: 'users', help: 'Instagram, WhatsApp, TikTok y más, en una fila.' },
  products: { label: 'Productos', icon: 'bag', help: 'Un catálogo con fotos y precios. Te piden por WhatsApp.' },
  payment: { label: 'Cobro', icon: 'card', help: 'Un botón para coordinar un pago o una seña.' },
  form: { label: 'Formulario', icon: 'mail', help: 'Para que te dejen sus datos y te escriban.' },
  text: { label: 'Texto', icon: 'type', help: 'Un título y un párrafo para contar algo.' },
  embed: { label: 'Video o música', icon: 'play', help: 'Un video de YouTube o Vimeo, o música de Spotify, dentro de tu página.' },
}
export const BLOCK_TYPES = Object.keys(BLOCK_META) as BlockType[]

export const ILLUSTRATIONS: [string, string][] = [
  ['bag', 'Bolsa'], ['mug', 'Taza'], ['bowl', 'Bowl'], ['plate', 'Plato'], ['planter', 'Maceta'], ['box', 'Caja'], ['gift', 'Regalo'],
]

export const NETWORK_PLACEHOLDER: Record<string, string> = {
  instagram: 'tuusuario', tiktok: 'tuusuario', whatsapp: 'Vacío: usa el número de Ajustes', youtube: 'tucanal',
  facebook: 'tupagina', x: 'tuusuario', threads: 'tuusuario', linkedin: 'tunombre o company/tuempresa', telegram: 'tuusuario',
  spotify: 'Pegá el link de tu perfil', twitch: 'tucanal', pinterest: 'tuusuario', github: 'tuusuario', behance: 'tuusuario',
  soundcloud: 'tuusuario', discord: 'Código de tu invitación', snapchat: 'tuusuario', mercadolibre: 'Pegá el link de tu tienda',
  web: 'tusitio.com', email: 'hola@tusitio.com',
}

let counter = 0
export const tempId = (prefix: string) => `tmp_${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`

export const isTemp = (id: string) => id.startsWith('tmp_')

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export function newProduct(): EProduct {
  const id = tempId('p')
  return {
    id, key: id, name: '', description: '', price: '', compare_at_price: '', stock: '', image_path: null,
    illustration: { kind: 'bag', color: '#8DB6A4' }, active: true,
  }
}

export function newBlock(type: BlockType): EBlock {
  const id = tempId('b')
  const base = { id, key: id, visible: true, starts_at: null, ends_at: null }
  switch (type) {
    case 'link': return { ...base, type, data: { title: '', url: '', featured: false } }
    case 'social': return { ...base, type, data: { items: [{ net: 'instagram', handle: '' }] } }
    case 'products': return { ...base, type, data: { title: 'Productos', layout: 'grid' }, products: [newProduct()] }
    case 'payment': return { ...base, type, data: { title: 'Seña / pago', desc: '', mode: 'fixed', amount: '', button: 'Pagar' } }
    case 'form':
      return {
        ...base, type,
        data: {
          kind: 'contacto', title: 'Escribinos', desc: '', fields: { name: true, email: true, whatsapp: false, message: true },
          button: 'Enviar', thanks: '¡Gracias! Te respondemos pronto.',
        },
      }
    case 'text': return { ...base, type, data: { title: '', text: '' } }
    case 'embed': return { ...base, type, data: { url: '', title: '' } }
  }
}

export function docFromApi(api: ApiDoc): EDoc {
  const blocks: EBlock[] = []
  for (const b of api.blocks ?? []) {
    const base = { id: b.id, key: b.id, visible: b.visible !== false, starts_at: b.starts_at ?? null, ends_at: b.ends_at ?? null }
    const data = (b.data && typeof b.data === 'object' ? b.data : {}) as Record<string, unknown>
    switch (b.type) {
      case 'link': blocks.push({ ...base, type: 'link', data: data as LinkData }); break
      case 'social': blocks.push({ ...base, type: 'social', data: { items: [], ...(data as SocialData) } }); break
      case 'text': blocks.push({ ...base, type: 'text', data: data as TextData }); break
      case 'embed': blocks.push({ ...base, type: 'embed', data: data as EmbedData }); break
      case 'form': blocks.push({ ...base, type: 'form', data: { fields: {}, ...(data as FormData_) } }); break
      case 'payment': {
        const d = data as PaymentData
        blocks.push({ ...base, type: 'payment', data: { ...d, amount: d.amount === undefined || d.amount === null ? '' : String(d.amount) } })
        break
      }
      case 'products':
        blocks.push({
          ...base, type: 'products', data: data as ProductsData,
          products: (b.products ?? []).map((p) => ({
            id: p.id, key: p.id, name: text(p.name), description: text(p.description), price: text(p.price),
            compare_at_price: text(p.compare_at_price), stock: text(p.stock), image_path: p.image_path ?? null,
            illustration: p.illustration ?? null, active: p.active !== false,
          })),
        })
        break
      default: break
    }
  }
  return {
    name: text(api.name), bio: text(api.bio), location: text(api.location), avatar_path: api.avatar_path ?? null,
    design: { ...(api.design ?? {}) }, settings: { ...(api.settings ?? {}) }, blocks,
  }
}

/** "1.500,50" / "1500.5" / "$ 1500" -> 1500.5. Vacío o inválido -> 0. */
export function toNumber(s: string | number | undefined | null): number {
  if (typeof s === 'number') return Number.isFinite(s) && s > 0 ? s : 0
  let t = String(s ?? '').trim().replace(/[^\d.,-]/g, '')
  if (!t) return 0
  // Formato argentino: el punto separa miles y la coma los decimales.
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if ((t.match(/\./g) ?? []).length > 1 || /^\d{1,3}\.\d{3}$/.test(t)) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) && n > 0 ? Math.min(n, 9_999_999_999) : 0
}

const cleanDesign = (d: Design): Design => {
  const out: Design = {}
  if (d.theme) out.theme = d.theme
  if (d.accent) out.accent = d.accent
  if (d.shape) out.shape = d.shape
  if (d.style) out.style = d.style
  if (d.font) out.font = d.font
  // Del fondo propio solo se guarda lo que corresponde al tipo elegido.
  if (d.bgKind === 'color') Object.assign(out, { bgKind: 'color', bgColor: d.bgColor })
  if (d.bgKind === 'gradient') Object.assign(out, { bgKind: 'gradient', bgColor: d.bgColor, bgColor2: d.bgColor2, bgAngle: d.bgAngle ?? 160 })
  if (d.bgKind === 'image') Object.assign(out, { bgKind: 'image', bgImage: d.bgImage ?? null, bgDim: d.bgDim ?? 30, bgText: d.bgText ?? 'claro' })
  return out
}

/** Lo que se manda a PUT /api/editor/[pageId]. El link (slug) se cambia desde el panel. */
export function toPayload(doc: EDoc) {
  return {
    name: doc.name.trim(),
    bio: doc.bio.trim(),
    location: doc.location.trim(),
    avatar_path: doc.avatar_path,
    design: cleanDesign(doc.design),
    settings: doc.settings,
    blocks: doc.blocks.map((b) => {
      const common = { id: b.id, type: b.type, visible: b.visible, starts_at: b.starts_at, ends_at: b.ends_at }
      if (b.type === 'products') {
        return {
          ...common, data: b.data,
          products: b.products.map((p) => {
            const stock = p.stock.trim() === '' ? null : Math.max(0, Math.floor(toNumber(p.stock)))
            const compare = toNumber(p.compare_at_price)
            return {
              id: p.id, name: p.name.trim(), description: p.description.trim(), price: toNumber(p.price),
              compare_at_price: compare > 0 ? compare : null, stock, image_path: p.image_path,
              illustration: p.image_path ? null : p.illustration, active: p.active,
            }
          }),
        }
      }
      if (b.type === 'payment') {
        const amount = toNumber(b.data.amount)
        return { ...common, data: { ...b.data, amount: amount > 0 ? amount : undefined } }
      }
      return { ...common, data: b.data }
    }),
  }
}

/** Reemplaza los ids temporales por los reales que devolvió el servidor. */
export function mapIds(doc: EDoc, ids: Record<string, string>): EDoc {
  return {
    ...doc,
    blocks: doc.blocks.map((b) => {
      const id = ids[b.id] ?? b.id
      if (b.type !== 'products') return { ...b, id }
      return { ...b, id, products: b.products.map((p) => ({ ...p, id: ids[p.id] ?? p.id })) }
    }),
  }
}

/** Convierte el documento del editor en lo que lee la página pública, para la vista previa. */
export function toPublicData(doc: EDoc, meta: { id: string; slug: string; plan: Plan }): PublicPageData {
  const visible = doc.blocks.filter((b) => b.visible)
  const blocks = visible.map((b) => {
    if (b.type === 'payment') return { id: b.id, type: 'payment', data: { ...b.data, amount: toNumber(b.data.amount) || undefined } }
    return { id: b.id, type: b.type, data: b.data }
  }) as PublicBlock[]
  const products: PublicProduct[] = visible.flatMap((b) =>
    b.type !== 'products' ? [] : b.products.filter((p) => p.active).map((p) => {
      const compare = toNumber(p.compare_at_price)
      return {
        id: p.id, block_id: b.id, name: p.name.trim() || 'Producto sin nombre', description: p.description.trim(),
        price: toNumber(p.price), compare_at_price: compare > 0 ? compare : null,
        stock: p.stock.trim() === '' ? null : Math.max(0, Math.floor(toNumber(p.stock))),
        image_path: p.image_path, illustration: p.image_path ? null : p.illustration,
      }
    }),
  )
  return {
    page: {
      id: meta.id, slug: meta.slug, name: doc.name, bio: doc.bio, location: doc.location,
      avatar_path: doc.avatar_path, design: doc.design, settings: doc.settings, plan: meta.plan,
    },
    blocks,
    products,
    integrations: { mercadopago: false, stripe: false, transfer: false, whatsapp_orders: true, meta_pixel_id: null, ga4_id: null },
  }
}

const hasWhatsapp = (s: PageSettings) => String(s.whatsapp ?? '').replace(/\D/g, '').length >= 8

/** Aviso corto sobre un bloque que hoy no se vería, o se vería incompleto. */
export function blockWarning(b: EBlock, settings: PageSettings): string | null {
  switch (b.type) {
    case 'link':
      if (!b.data.url?.trim()) return 'Falta la dirección: mientras tanto el botón no se muestra.'
      if (!safeUrl(b.data.url)) return 'Esa dirección no parece válida. Probá con https://…'
      return null
    case 'social': {
      const items = b.data.items ?? []
      if (!items.length) return 'Agregá al menos una red: mientras tanto el bloque no se muestra.'
      if (items.some((it) => !String(it.handle ?? '').trim() && !(it.net === 'whatsapp' && hasWhatsapp(settings)))) {
        return 'Hay redes sin usuario: esas no se muestran.'
      }
      return null
    }
    case 'products': {
      const active = b.products.filter((p) => p.active)
      if (!active.length) return 'No hay productos activos: mientras tanto el bloque no se muestra.'
      if (!hasWhatsapp(settings)) return 'Cargá tu WhatsApp en Ajustes para recibir los pedidos.'
      return null
    }
    case 'payment':
      return hasWhatsapp(settings) ? null : 'Cargá tu WhatsApp en Ajustes: el cobro se coordina por ahí.'
    case 'form': {
      const f = b.data.fields ?? {}
      if (!f.name && !f.email && !f.whatsapp && !f.message) return 'Elegí al menos un campo para pedir.'
      if (!f.email && !f.whatsapp) return 'Pedí email o WhatsApp para poder responderle a la persona.'
      return null
    }
    case 'text':
      return !b.data.title?.trim() && !b.data.text?.trim() ? 'Está vacío: mientras tanto no se muestra.' : null
    case 'embed':
      if (!b.data.url?.trim()) return 'Pegá un link de YouTube, Spotify o Vimeo: mientras tanto el bloque no se muestra.'
      return parseEmbed(b.data.url) ? null : 'Ese link no es de YouTube, Spotify ni Vimeo (o está incompleto). No se muestra.'
  }
}

/** Resumen de una línea para el bloque cerrado. */
export function blockSummary(b: EBlock): string {
  switch (b.type) {
    case 'link': return b.data.title?.trim() || b.data.url?.trim() || 'Sin completar'
    case 'social': {
      const names = (b.data.items ?? []).map((it) => NETWORKS[it.net]?.label).filter(Boolean)
      return names.length ? names.join(', ') : 'Sin redes'
    }
    case 'products': {
      const n = b.products.length
      return `${b.data.title?.trim() || 'Productos'} · ${n} ${n === 1 ? 'producto' : 'productos'}`
    }
    case 'payment': return b.data.title?.trim() || 'Cobro'
    case 'form': return b.data.title?.trim() || 'Formulario'
    case 'text': return b.data.title?.trim() || b.data.text?.trim().slice(0, 40) || 'Sin completar'
    case 'embed': return b.data.title?.trim() || parseEmbed(b.data.url)?.label || b.data.url?.trim() || 'Sin completar'
  }
}

export function move<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const to = index + dir
  if (to < 0 || to >= list.length) return list
  const next = list.slice()
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}
