import { createHmac, timingSafeEqual } from 'node:crypto'
import { PLAN_LABEL } from '@/lib/types'
import type { PaidPlan } from '@/lib/billing'

/**
 * Cliente mínimo de Mercado Pago (Checkout Pro, API de preferencias) y verificación de webhooks.
 * Variables de entorno: MP_ACCESS_TOKEN (credencial de producción) y MP_WEBHOOK_SECRET (firma secreta del webhook).
 * Si cambiás a la API de Orders de Mercado Pago, el cambio queda dentro de este archivo.
 */
const API = 'https://api.mercadopago.com'

export const mpConfigured = () => Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET)

export type MpPayment = {
  id: number | string
  status: string
  status_detail?: string
  external_reference?: string | null
  transaction_amount?: number
  currency_id?: string
}

export class MpError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

type Fetch = typeof fetch

async function mpFetch(path: string, init: RequestInit, fetcher: Fetch = fetch): Promise<unknown> {
  const token = process.env.MP_ACCESS_TOKEN
  if (!token) throw new MpError('Mercado Pago no está configurado.', 503)
  const res = await fetcher(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
  const text = await res.text()
  let body: unknown = null
  try { body = text ? JSON.parse(text) : null } catch { /* respuesta que no es JSON */ }
  if (!res.ok) {
    const msg = (body as { message?: string } | null)?.message
    throw new MpError(msg ? `Mercado Pago: ${msg}` : `Mercado Pago respondió ${res.status}.`, res.status)
  }
  return body
}

/** Arma el cuerpo de la preferencia. Exportado para poder probarlo sin llamar a la API. */
export function preferenceBody(o: {
  orderId: string; plan: PaidPlan; months: number; amount: number; email?: string | null; siteUrl: string; now?: number
}) {
  const label = PLAN_LABEL[o.plan] ?? o.plan
  const back = (r: string) => `${o.siteUrl}/panel/plan?pago=${r}`
  return {
    items: [{
      id: `${o.plan}-${o.months}m`,
      title: `Publi-City ${label} · ${o.months} ${o.months === 1 ? 'mes' : 'meses'}`,
      description: `Plan ${label} de Publi-City por ${o.months} ${o.months === 1 ? 'mes' : 'meses'}`,
      quantity: 1,
      currency_id: 'ARS',
      unit_price: o.amount,
    }],
    external_reference: o.orderId, // UUID: 36 caracteres, solo letras, números y guiones
    notification_url: `${o.siteUrl}/api/mercadopago/webhook`,
    back_urls: { success: back('ok'), pending: back('pendiente'), failure: back('error') },
    auto_return: 'approved',
    statement_descriptor: 'PUBLI-CITY',
    ...(o.email ? { payer: { email: o.email } } : {}),
    expires: true,
    expiration_date_to: new Date((o.now ?? Date.now()) + 48 * 3600 * 1000).toISOString().replace('Z', '-00:00'),
  }
}

export async function createPreference(body: ReturnType<typeof preferenceBody>, orderId: string, fetcher?: Fetch): Promise<{ id: string; init_point: string }> {
  const r = (await mpFetch('/checkout/preferences', { method: 'POST', body: JSON.stringify(body), headers: { 'X-Idempotency-Key': orderId } }, fetcher)) as { id?: string; init_point?: string } | null
  if (!r?.id || !r.init_point || !r.init_point.startsWith('https://')) throw new MpError('Mercado Pago no devolvió el link de pago.', 502)
  return { id: r.id, init_point: r.init_point }
}

export async function getPayment(id: string, fetcher?: Fetch): Promise<MpPayment> {
  if (!/^[0-9]{1,20}$/.test(id)) throw new MpError('Identificador de pago inválido.', 400)
  const r = (await mpFetch(`/v1/payments/${id}`, { method: 'GET' }, fetcher)) as MpPayment | null
  if (!r || r.id === undefined) throw new MpError('Pago no encontrado.', 404)
  return r
}

/**
 * Verifica la firma `x-signature` de un webhook: HMAC-SHA256 (hex) con la firma secreta de la aplicación
 * sobre `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` (se omite lo que no venga en la notificación).
 */
export function verifySignature(o: { xSignature: string | null; xRequestId: string | null; dataId: string | null; secret: string }): boolean {
  if (!o.xSignature || !o.secret) return false
  let ts = '', v1 = ''
  for (const part of o.xSignature.split(',')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim()
    if (k === 'ts') ts = v
    else if (k === 'v1') v1 = v
  }
  if (!ts || !/^[0-9a-f]{64}$/i.test(v1)) return false
  let manifest = ''
  if (o.dataId) manifest += `id:${/^[0-9a-z]+$/i.test(o.dataId) ? o.dataId.toLowerCase() : o.dataId};`
  if (o.xRequestId) manifest += `request-id:${o.xRequestId};`
  manifest += `ts:${ts};`
  const expected = createHmac('sha256', o.secret).update(manifest).digest()
  const given = Buffer.from(v1, 'hex')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
