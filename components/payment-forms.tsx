'use client'
import { useState } from 'react'
import { ActionForm, Submit } from '@/components/action-form'
import type { ActionResult } from '@/components/action-form'
import { MONTH_OPTIONS, PLAN_PRICE, priceFor, type PaidPlan } from '@/lib/billing'

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>

/** Formulario para registrar un pago (desde un aviso o a mano). El monto se sugiere según plan y meses. */
export function RegisterPaymentForm({
  action, initialPlan = 'pro', initialMonths = 1, note, button = 'Confirmar pago',
}: { action: Action; initialPlan?: PaidPlan; initialMonths?: number; note?: string; button?: string }) {
  const [plan, setPlan] = useState<PaidPlan>(initialPlan)
  const [months, setMonths] = useState(initialMonths)
  const [amount, setAmount] = useState('')
  const suggested = priceFor(plan, months)
  return (
    <ActionForm action={action} className="inline-form" onReset={() => { setPlan(initialPlan); setMonths(initialMonths); setAmount('') }}>
      <div className="field">
        <label className="label">Plan</label>
        <select className="select" name="plan" value={plan} onChange={(e) => setPlan(e.target.value as PaidPlan)}>
          <option value="pro">Pro ({PLAN_PRICE.pro.toLocaleString('es-AR')}/mes)</option>
          <option value="negocio">Negocio ({PLAN_PRICE.negocio.toLocaleString('es-AR')}/mes)</option>
        </select>
      </div>
      <div className="field">
        <label className="label">Meses</label>
        <select className="select" name="months" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
          {Array.from(new Set<number>([...MONTH_OPTIONS, initialMonths])).sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <div className="field">
        <label className="label">Monto recibido (ARS)</label>
        <input className="input" name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(suggested)} />
      </div>
      <div className="field">
        <label className="label">Referencia (opcional)</label>
        <input className="input" name="reference" maxLength={120} placeholder="Nº de operación o código PUB-…" />
      </div>
      <div className="field wide">
        <label className="label">Nota interna (opcional)</label>
        <input className="input" name="note" maxLength={500} defaultValue={note} />
      </div>
      <Submit className="btn btn-primary" pendingText="Registrando…">{button}</Submit>
      <p className="hint wide">Si dejás el monto vacío se usa {suggested.toLocaleString('es-AR')}. Si ya tenía ese plan vigente, los meses se suman al final del período actual.</p>
    </ActionForm>
  )
}
