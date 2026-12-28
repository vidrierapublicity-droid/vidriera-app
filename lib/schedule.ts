// Programar bloques: "mostrar desde / hasta". Todo se escribe en la hora de la página
// (por defecto Argentina) y se guarda como fecha exacta (UTC) en la base.

export const DEFAULT_TZ = 'America/Argentina/Buenos_Aires'

function validTz(tz: string | undefined): string {
  const t = tz || DEFAULT_TZ
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: t })
    return t
  } catch {
    return DEFAULT_TZ
  }
}

type Parts = { y: number; mo: number; d: number; h: number; mi: number }

function partsIn(ms: number, tz: string): Parts & { s: number } {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const o: Record<string, number> = {}
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== 'literal') o[p.type] = Number(p.value)
  return { y: o.year, mo: o.month, d: o.day, h: o.hour === 24 ? 0 : o.hour, mi: o.minute, s: o.second }
}

/** Diferencia (ms) entre la hora de pared de `tz` y UTC en ese instante. */
function offsetMs(ms: number, tz: string): number {
  const p = partsIn(ms, tz)
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000
}

/** Fecha guardada (ISO) → valor para <input type="datetime-local"> en la hora de la página. */
export function toInputValue(iso: string | null | undefined, tz?: string): string {
  if (!iso) return ''
  const ms = new Date(iso).getTime()
  if (!Number.isFinite(ms)) return ''
  const p = partsIn(ms, validTz(tz))
  const z = (n: number) => String(n).padStart(2, '0')
  return `${p.y}-${z(p.mo)}-${z(p.d)}T${z(p.h)}:${z(p.mi)}`
}

/** Valor de <input type="datetime-local"> en la hora de la página → fecha exacta (ISO, UTC). */
export function fromInputValue(local: string, tz?: string): string | null {
  const m = String(local ?? '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)
  if (!m) return null
  const zone = validTz(tz)
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  const first = guess - offsetMs(guess, zone)
  const second = guess - offsetMs(first, zone)
  const out = new Date(second)
  return Number.isFinite(out.getTime()) ? out.toISOString() : null
}

export type ScheduleState = 'none' | 'waiting' | 'live' | 'ended'

export function scheduleState(starts: string | null | undefined, ends: string | null | undefined, now = Date.now()): ScheduleState {
  const s = starts ? new Date(starts).getTime() : NaN
  const e = ends ? new Date(ends).getTime() : NaN
  if (!Number.isFinite(s) && !Number.isFinite(e)) return 'none'
  if (Number.isFinite(s) && now < s) return 'waiting'
  if (Number.isFinite(e) && now >= e) return 'ended'
  return 'live'
}

/** Fechas incoherentes (termina antes de empezar). */
export function scheduleError(starts: string | null | undefined, ends: string | null | undefined): string | null {
  if (!starts || !ends) return null
  return new Date(ends).getTime() <= new Date(starts).getTime() ? 'La fecha de fin tiene que ser posterior a la de inicio.' : null
}

function short(iso: string, tz?: string): string {
  const v = toInputValue(iso, tz) // YYYY-MM-DDTHH:mm
  const [d, t] = v.split('T')
  const [, mo, da] = d.split('-')
  return `${da}/${mo} ${t}`
}

/** Texto corto para la lista de bloques: "desde 24/12 20:00", "hasta 31/12 23:59", "terminó el 31/12". */
export function scheduleLabel(starts: string | null | undefined, ends: string | null | undefined, tz?: string, now = Date.now()): string {
  const st = scheduleState(starts, ends, now)
  if (st === 'none') return ''
  if (st === 'ended') return `terminó el ${short(ends as string, tz).split(' ')[0]}`
  if (st === 'waiting') return `se muestra desde ${short(starts as string, tz)}`
  return ends ? `se muestra hasta ${short(ends, tz)}` : ''
}
