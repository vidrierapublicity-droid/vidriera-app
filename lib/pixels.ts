// Píxeles de seguimiento por página (Meta, Google Analytics 4 y TikTok).
// Los ID se validan con expresiones estrictas ANTES de meterlos en un script:
// lo que no coincide se ignora, así nadie puede inyectar código desde Ajustes.
import type { PageSettings } from '@/lib/types'

export const META_RE = /^\d{8,20}$/
export const GA4_RE = /^G-[A-Z0-9]{4,20}$/
export const TIKTOK_RE = /^[A-Z0-9]{10,30}$/

export type PixelIds = { meta?: string; ga4?: string; tiktok?: string }

/** Limpia lo que la persona pega: espacios, minúsculas, o el código entero del píxel. */
export function cleanPixelInput(kind: keyof PixelIds, raw: string): string {
  const s = String(raw ?? '').trim()
  if (kind === 'meta') {
    const fromCode = s.match(/fbq\(\s*['"]init['"]\s*,\s*['"]?(\d{8,20})/)
    return fromCode ? fromCode[1] : s.replace(/[\s-]/g, '')
  }
  if (kind === 'ga4') {
    const fromCode = s.match(/G-[A-Za-z0-9]{4,20}/)
    return (fromCode ? fromCode[0] : s.replace(/\s/g, '')).toUpperCase()
  }
  const fromCode = s.match(/ttq\.load\(\s*['"]([A-Za-z0-9]{10,30})['"]/)
  return (fromCode ? fromCode[1] : s.replace(/\s/g, '')).toUpperCase()
}

export function isValidPixel(kind: keyof PixelIds, value: string | undefined): boolean {
  const v = String(value ?? '')
  return kind === 'meta' ? META_RE.test(v) : kind === 'ga4' ? GA4_RE.test(v) : TIKTOK_RE.test(v)
}

/**
 * ID que se van a cargar en la página pública. Solo en los planes Pro y Negocio.
 * Respeta lo configurado en la página y, si no hay nada, lo de la cuenta (integrations).
 */
export function pixelIds(
  settings: PageSettings | null | undefined,
  integrations: { meta_pixel_id?: string | null; ga4_id?: string | null } | null | undefined,
  plan: string | undefined,
): PixelIds {
  if (plan !== 'pro' && plan !== 'negocio') return {}
  const out: PixelIds = {}
  const meta = cleanPixelInput('meta', settings?.metaPixel || integrations?.meta_pixel_id || '')
  const ga4 = cleanPixelInput('ga4', settings?.ga4Id || integrations?.ga4_id || '')
  const tiktok = cleanPixelInput('tiktok', settings?.tiktokPixel || '')
  if (META_RE.test(meta)) out.meta = meta
  if (GA4_RE.test(ga4)) out.ga4 = ga4
  if (TIKTOK_RE.test(tiktok)) out.tiktok = tiktok
  return out
}

/** Fragmentos oficiales de cada servicio, con el ID ya validado. */
export const metaSnippet = (id: string) =>
  `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${id}');fbq('track','PageView');`

export const ga4Src = (id: string) => `https://www.googletagmanager.com/gtag/js?id=${id}`
export const ga4Snippet = (id: string) =>
  `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${id}');`

export const tiktokSnippet = (id: string) =>
  `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page();}(window,document,'ttq');`

/** Cómo se llama cada acción de Publi-City en cada servicio. */
const EVENTS: Record<string, { meta?: [string, boolean]; ga?: string; tt?: string }> = {
  click: { meta: ['LinkClick', true], ga: 'select_content', tt: 'ClickButton' },
  view_item: { meta: ['ViewContent', false], ga: 'view_item', tt: 'ViewContent' },
  add_to_cart: { meta: ['AddToCart', false], ga: 'add_to_cart', tt: 'AddToCart' },
  begin_checkout: { meta: ['InitiateCheckout', false], ga: 'begin_checkout', tt: 'InitiateCheckout' },
  contact: { meta: ['Contact', false], ga: 'contact', tt: 'Contact' },
  lead: { meta: ['Lead', false], ga: 'generate_lead', tt: 'SubmitForm' },
}

type PixelWindow = {
  fbq?: (...a: unknown[]) => void
  gtag?: (...a: unknown[]) => void
  ttq?: { track?: (...a: unknown[]) => void }
}

/** Avisa a los píxeles activos que pasó algo en la página. No hace nada si no hay ninguno cargado. */
export function firePixels(type: string, win: PixelWindow = typeof window === 'undefined' ? {} : (window as unknown as PixelWindow)) {
  const ev = EVENTS[type]
  if (!ev) return
  try {
    if (ev.meta && typeof win.fbq === 'function') win.fbq(ev.meta[1] ? 'trackCustom' : 'track', ev.meta[0])
    if (ev.ga && typeof win.gtag === 'function') win.gtag('event', ev.ga, ev.ga === 'select_content' ? { content_type: 'link' } : {})
    if (ev.tt && win.ttq && typeof win.ttq.track === 'function') win.ttq.track(ev.tt)
  } catch {
    /* un píxel roto nunca debe romper la página */
  }
}
