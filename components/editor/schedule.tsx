'use client'
import { Icon } from '@/components/icons'
import { DEFAULT_TZ, fromInputValue, scheduleError, scheduleLabel, scheduleState, toInputValue } from '@/lib/schedule'

/**
 * "Programar": el bloque se muestra solo entre dos fechas. Sirve para promociones,
 * lanzamientos o eventos: se prenden y se apagan solos.
 */
export function SchedulePanel({
  starts, ends, tz, onChange,
}: {
  starts: string | null
  ends: string | null
  tz?: string
  onChange: (next: { starts_at: string | null; ends_at: string | null }) => void
}) {
  const zone = tz || DEFAULT_TZ
  const state = scheduleState(starts, ends)
  const error = scheduleError(starts, ends)
  const label = scheduleLabel(starts, ends, zone)
  const isArg = zone === DEFAULT_TZ

  return (
    <div className="ed-sched">
      <p className="ed-sched-h"><Icon name="calendar" /><span>Programar</span></p>
      <div className="ed-sched-row">
        <label className="field">
          <span className="label">Mostrar desde</span>
          <input className="input" type="datetime-local" value={toInputValue(starts, zone)} onChange={(e) => onChange({ starts_at: fromInputValue(e.target.value, zone), ends_at: ends })} />
        </label>
        <label className="field">
          <span className="label">Dejar de mostrar</span>
          <input className="input" type="datetime-local" value={toInputValue(ends, zone)} onChange={(e) => onChange({ starts_at: starts, ends_at: fromInputValue(e.target.value, zone) })} />
        </label>
      </div>
      {error ? <p className="notice notice-err" role="alert">{error}</p> : null}
      {!error && label ? <p className={`ed-sched-state is-${state}`}>{state === 'ended' ? 'Este bloque ya no se muestra:' : state === 'waiting' ? 'Todavía no se muestra:' : 'Programado:'} {label}.</p> : null}
      <p className="hint">Las horas son de {isArg ? 'Argentina' : zone}. Es opcional: dejalo vacío para mostrarlo siempre. Los cambios en la página pública pueden tardar hasta 5 minutos.</p>
      {starts || ends ? (
        <div><button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange({ starts_at: null, ends_at: null })}>Quitar programación</button></div>
      ) : null}
    </div>
  )
}
