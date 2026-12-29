// Dominio propio: validación y reglas (sin red, se prueba solo).

const DOMAIN_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/

/** Dominios por cuenta según el plan: Pro uno, Negocio uno por página. */
export const DOMAIN_LIMIT: Record<string, number> = { inicial: 0, pro: 1, negocio: 10 }

/** Los pedidos pendientes de otra cuenta se pueden pisar pasado este tiempo (evita que alguien "reserve" un dominio ajeno). */
export const PENDING_TTL_MS = 24 * 3600 * 1000

export type DomainCheck = { ok: true; domain: string; apex: boolean } | { ok: false; error: string }

/**
 * Deja "https://WWW.MiCafe.com.ar/ruta?x" en "www.micafe.com.ar".
 * Rechaza IP, localhost, direcciones internas y el propio dominio de Publi-City.
 */
export function normalizeDomain(input: string, ownHost = ''): DomainCheck {
  let s = String(input ?? '').trim().toLowerCase()
  if (!s) return { ok: false, error: 'Escribí tu dominio, por ejemplo www.micafe.com.ar.' }
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/\.$/, '')
  if (/\s|@/.test(s)) return { ok: false, error: 'Escribí solo el dominio, sin espacios ni arrobas.' }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s) || s.includes(':')) return { ok: false, error: 'Tiene que ser un nombre de dominio, no una dirección IP.' }
  if (s.startsWith('*.')) return { ok: false, error: 'No se admiten comodines (*).' }
  if (!DOMAIN_RE.test(s) || s.length > 253) return { ok: false, error: 'Ese dominio no parece válido. Ejemplo: www.micafe.com.ar' }
  const own = ownHost.toLowerCase().replace(/^www\./, '')
  if (own && (s === own || s.endsWith(`.${own}`))) return { ok: false, error: 'Ese dominio es el de Publi-City. Usá uno tuyo.' }
  if (/(^|\.)(vercel\.app|vercel\.dev|localhost|local|internal|invalid|example)$/.test(s)) return { ok: false, error: 'Ese dominio no se puede usar.' }
  const apex = s.split('.').length === registrableLabels(s)
  return { ok: true, domain: s, apex }
}

/** Cuántas etiquetas tiene el dominio "registrable": micafe.com = 2, micafe.com.ar = 3. */
export function registrableLabels(domain: string): number {
  const labels = domain.split('.')
  const tld = labels[labels.length - 1] ?? ''
  const second = labels[labels.length - 2] ?? ''
  return tld.length === 2 && /^(com|net|org|gob|gov|edu|mil|int|tur|coop|mutual|bet|ar)$/.test(second) ? 3 : 2
}

/** Nombre del registro DNS que hay que crear: "www" para www.micafe.com.ar, "@" para micafe.com.ar. */
export function dnsName(domain: string): string {
  const labels = domain.split('.')
  const sub = labels.slice(0, Math.max(0, labels.length - registrableLabels(domain)))
  return sub.length ? sub.join('.') : '@'
}

/** Host de la petición sin puerto y en minúsculas. */
export function hostOf(header: string | null | undefined): string {
  return String(header ?? '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')
}

/** ¿Es un host propio de Publi-City (no un dominio de cliente)? */
export function isOwnHost(host: string, siteHost: string): boolean {
  const own = siteHost.toLowerCase().replace(/^www\./, '')
  return (
    !host ||
    host === own || host === `www.${own}` ||
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost') ||
    host.endsWith('.vercel.app')
  )
}

/** Rutas que un dominio propio deja pasar tal cual (assets y los endpoints que usa la página pública). */
export function isPassThrough(pathname: string): boolean {
  return (
    pathname.startsWith('/_next/') ||
    pathname === '/api/e' || pathname === '/api/leads' ||
    pathname === '/icon.svg' || pathname === '/favicon.ico' || pathname === '/robots.txt'
  )
}
