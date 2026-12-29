import type { Metadata } from 'next'
import { PlanForm } from '@/components/plan-form'
import { PlanPill } from '@/components/pills'
import { Icon } from '@/components/icons'
import { requireUser } from '@/lib/auth'
import { GRACE_DAYS, PLAN_PRICE, TRANSFER, billingState, hasTransferDetails, isPaidPlan, paymentCode } from '@/lib/billing'
import { LEGAL } from '@/lib/legal'
import { dateTime, day, money } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { PLAN_LABEL } from '@/lib/types'
import { sendPaymentNotice, startCheckout } from '@/app/panel/plan/actions'
import { mpConfigured } from '@/lib/mercadopago'
import { reconcileReturn } from '@/lib/mp-reconcile'
import { PayRefresh } from '@/components/pay-refresh'

export const metadata: Metadata = { title: 'Mi plan' }
export const dynamic = 'force-dynamic'

type Account = { id: string; name: string; plan: string; status: string; trial_ends_at: string | null; paid_until: string | null }
type Payment = { id: string; method: string; plan: string; months: number; amount: number; period_start: string; period_end: string; created_at: string }
type Notice = { id: string; plan: string; months: number; created_at: string }

export default async function PlanPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser('/panel/plan')
  const sp = await searchParams
  // Al volver de Mercado Pago se confirma el pago en el momento (sin esperar al webhook)
  if (sp.pago === 'ok' || sp.pago === 'pendiente') await reconcileReturn(sp.payment_id ?? sp.collection_id)
  const supabase = await createClient()
  const { data: accountsData } = await supabase.from('accounts').select('id, name, plan, status, trial_ends_at, paid_until').order('created_at')
  const accounts = (accountsData ?? []) as Account[]

  const details = [
    TRANSFER.holder && { label: 'Titular', value: TRANSFER.holder },
    TRANSFER.cuit && { label: 'CUIT / CUIL', value: TRANSFER.cuit },
    TRANSFER.bank && { label: 'Banco', value: TRANSFER.bank },
    TRANSFER.cbu && { label: 'CBU / CVU', value: TRANSFER.cbu },
    TRANSFER.alias && { label: 'Alias', value: TRANSFER.alias },
  ].filter(Boolean) as { label: string; value: string }[]

  const cards = await Promise.all(
    accounts.map(async (a) => {
      const [{ data: pays }, { data: notices }] = await Promise.all([
        supabase.from('payments').select('id, method, plan, months, amount, period_start, period_end, created_at').eq('account_id', a.id).order('created_at', { ascending: false }).limit(12),
        supabase.from('payment_notices').select('id, plan, months, created_at').eq('account_id', a.id).eq('status', 'pendiente').limit(1),
      ])
      const payList = (pays ?? []) as Payment[]
      // ¿Se acreditó un pago de Mercado Pago en los últimos minutos? (para el cartel al volver del checkout)
      const recentMp = payList.some((p) => p.method === 'mercadopago' && Date.now() - new Date(p.created_at).getTime() < 15 * 60000)
      return { a, payments: payList, notice: ((notices ?? []) as Notice[])[0] ?? null, recentMp }
    }),
  )

  return (
    <>
      <div className="ph"><div><h1>Mi plan</h1><p className="ph-sub">Pagás por transferencia, sin tarjeta y sin débito automático.</p></div></div>

      <div className="stack narrow">
        {sp.pago ? <ReturnNotice kind={sp.pago} activated={cards.some((c) => c.recentMp)} /> : null}
        {cards.length === 0 ? <section className="card pad"><p className="hint">No encontramos una cuenta para mostrar.</p></section> : null}
        {cards.map(({ a, payments, notice }) => {
          const b = billingState(a)
          const suspended = a.status !== 'activa'
          return (
            <section key={a.id} className="card pad stack plan-card" aria-label={`Plan de ${a.name}`}>
              <div className="cc-head">
                <div>
                  <h2 className="cc-title">{a.name}</h2>
                  <p className="cc-sub">{statusText(a, b.state, b.daysLeft)}</p>
                </div>
                <PlanPill plan={a.plan} trialEndsAt={a.trial_ends_at} />
              </div>

              {b.state === 'expiring' || b.state === 'grace' ? (
                <p className={`notice ${b.state === 'grace' ? 'notice-err' : ''}`} role="status">
                  {b.state === 'grace'
                    ? `Tu plan venció. Tenés ${GRACE_DAYS} días para renovarlo; después tu cuenta pasa al plan Inicial (1 página, hasta 5 productos). No se borra nada.`
                    : `Tu plan vence ${b.daysLeft === 0 ? 'hoy' : b.daysLeft === 1 ? 'mañana' : `en ${b.daysLeft} días`}. Renovarlo ahora suma los meses al final del período actual: no perdés días.`}
                </p>
              ) : null}

              {notice ? (
                <p className="notice" role="status">
                  <Icon name="check" /> Recibimos tu aviso de transferencia ({PLAN_LABEL[notice.plan]}, {notice.months} {notice.months === 1 ? 'mes' : 'meses'}) el {dateTime(notice.created_at)}. Lo estamos revisando.
                </p>
              ) : null}

              <h3 className="sec-title">{a.plan === 'inicial' ? 'Pasate a un plan pago' : 'Renovar o cambiar de plan'}</h3>
              <PlanForm
                checkoutAction={startCheckout.bind(null, a.id)}
                noticeAction={sendPaymentNotice.bind(null, a.id)}
                mpEnabled={mpConfigured()}
                noticePending={Boolean(notice)}
                code={paymentCode(a.id)}
                initialPlan={isPaidPlan(a.plan) ? a.plan : 'pro'}
                hasDetails={hasTransferDetails()}
                details={details}
                disabled={suspended}
              />
              {!hasTransferDetails() ? <p className="hint">Soporte: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></p> : null}

              {payments.length ? (
                <>
                  <h3 className="sec-title">Tus pagos</h3>
                  <div className="st-tablewrap">
                    <table className="st-table">
                      <thead><tr><th>Fecha</th><th>Plan</th><th>Período</th><th>Medio</th><th className="num">Monto</th></tr></thead>
                      <tbody>
                        {payments.map((p) => (
                          <tr key={p.id}>
                            <td>{day(p.created_at)}</td>
                            <td>{PLAN_LABEL[p.plan] ?? p.plan}</td>
                            <td>{day(p.period_start)} al {day(p.period_end)}</td>
                            <td>{p.method === 'mercadopago' ? 'Mercado Pago' : 'Transferencia'}</td>
                            <td className="num">{money(p.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </section>
          )
        })}

        <section className="card pad stack">
          <h2 className="cc-title">Precios</h2>
          <p className="cc-sub">Pro {money(PLAN_PRICE.pro)} por mes · Negocio {money(PLAN_PRICE.negocio)} por mes. Si cambiamos los precios, te avisamos antes y no afectan lo que ya pagaste.</p>
        </section>
      </div>
    </>
  )
}

function statusText(a: Account, state: string, left: number | null): string {
  switch (state) {
    case 'free': return 'Estás en el plan Inicial, que es gratis.'
    case 'trial': return `Estás probando el plan ${PLAN_LABEL[a.plan]}: quedan ${left} ${left === 1 ? 'día' : 'días'} de prueba.`
    case 'active': return `Pago hasta el ${day(a.paid_until)} (quedan ${left} días).`
    case 'expiring': return `Pago hasta el ${day(a.paid_until)}.`
    case 'grace': return `Venció el ${day(a.paid_until)}.`
    default: return `Plan ${PLAN_LABEL[a.plan]} sin vencimiento.`
  }
}

function ReturnNotice({ kind, activated }: { kind: string; activated: boolean }) {
  if (kind === 'ok') {
    return activated
      ? <p className="notice notice-ok" role="status">¡Listo! Recibimos tu pago y tu plan ya está activo. Gracias por elegir Publi-City.</p>
      : (
        <p className="notice" role="status">
          Recibimos tu pago de Mercado Pago. Estamos confirmándolo, suele tardar unos segundos. Esta pantalla se actualiza sola.
          <PayRefresh />
        </p>
      )
  }
  if (kind === 'pendiente') {
    return <p className="notice" role="status">Tu pago quedó pendiente (por ejemplo, si elegiste pagar en efectivo). Apenas Mercado Pago nos avise que se acreditó, tu plan se activa solo.</p>
  }
  return <p className="notice notice-err" role="status">El pago no se completó y no se cobró nada. Podés intentarlo de nuevo o pagar por transferencia.</p>
}
