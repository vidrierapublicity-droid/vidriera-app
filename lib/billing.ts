// Precios y datos para cobrar los planes por transferencia. Se cambian acá, en un solo lugar.

export const PLAN_PRICE: Record<'pro' | 'negocio', number> = { pro: 11290, negocio: 26290 } // pesos por mes
export const MONTH_OPTIONS = [1, 3, 6, 12] as const
export const GRACE_DAYS = 3 // días de gracia después del vencimiento (igual que expire_paid_plans)

/**
 * Datos de la cuenta que recibe las transferencias. Completalos antes de salir a cobrar:
 * mientras estén vacíos, la pantalla "Mi plan" pide escribir al soporte en lugar de mostrarlos.
 */
export const TRANSFER = {
  holder: '', // titular de la cuenta
  cuit: '', // CUIT/CUIL
  bank: '', // banco o billetera
  cbu: '', // CBU o CVU
  alias: '', // alias
}

export const hasTransferDetails = () => Boolean(TRANSFER.cbu || TRANSFER.alias)

export type PaidPlan = keyof typeof PLAN_PRICE
export const isPaidPlan = (p: unknown): p is PaidPlan => p === 'pro' || p === 'negocio'
export const isMonths = (m: number): boolean => (MONTH_OPTIONS as readonly number[]).includes(m)

export const priceFor = (plan: PaidPlan, months: number) => PLAN_PRICE[plan] * months

/** Código para poner en el concepto de la transferencia y reconocer el pago. */
export const paymentCode = (accountId: string) => `ZOC-${accountId.replace(/-/g, '').slice(0, 6).toUpperCase()}`

export type BillingState = 'free' | 'trial' | 'active' | 'expiring' | 'grace' | 'manual'

/** En qué situación de cobro está una cuenta. */
export function billingState(
  a: { plan: string; trial_ends_at: string | null; paid_until: string | null },
  now = Date.now(),
): { state: BillingState; daysLeft: number | null } {
  if (a.plan === 'inicial') return { state: 'free', daysLeft: null }
  const day = 86400000
  if (a.paid_until) {
    const left = Math.ceil((new Date(a.paid_until).getTime() - now) / day)
    if (left > 7) return { state: 'active', daysLeft: left }
    if (left >= 0) return { state: 'expiring', daysLeft: left }
    return { state: 'grace', daysLeft: left }
  }
  if (a.trial_ends_at && new Date(a.trial_ends_at).getTime() > now) {
    return { state: 'trial', daysLeft: Math.ceil((new Date(a.trial_ends_at).getTime() - now) / day) }
  }
  return { state: 'manual', daysLeft: null }
}
