// Ayudas para el tablero de estadísticas (sin dependencias del navegador ni del servidor).
import type { PageStats } from '@/lib/types'
import { SOURCE_LABEL } from '@/lib/types'

/** Días de historial por plan: igual que plan_limits() en la base (Inicial 1 mes, Pro 6 meses, Negocio 1 año). */
export const STATS_DAYS: Record<string, number> = { inicial: 30, pro: 180, negocio: 365 }
export const PERIODS = [7, 30, 90, 180, 365] as const

export const planFor = (days: number) => (days <= 30 ? 'Inicial' : days <= 180 ? 'Pro' : 'Negocio')

/** Cómo se llama cada período en pantalla. */
export function periodLabel(days: number): string {
  switch (days) {
    case 7: return 'Última semana'
    case 30: return '1 mes'
    case 90: return '3 meses'
    case 180: return '6 meses'
    case 365: return '1 año'
    default: return `${days} días`
  }
}

/** "vs. el mes anterior", para la comparación de las tarjetas. */
export function previousLabel(days: number): string {
  switch (days) {
    case 1: return 'vs. el día anterior'
    case 7: return 'vs. la semana anterior'
    case 30: return 'vs. el mes anterior'
    case 90: return 'vs. los 3 meses anteriores'
    case 180: return 'vs. los 6 meses anteriores'
    case 365: return 'vs. el año anterior'
    default: return `vs. los ${days} días anteriores`
  }
}

export function pickDays(raw: string | undefined, plan: string): number {
  const max = STATS_DAYS[plan] ?? 30
  const asked = Number(raw)
  const want = (PERIODS as readonly number[]).includes(asked) ? asked : 30
  return Math.min(want, max)
}

export type Delta = { dir: 'up' | 'down' | 'flat' | 'new'; pct: number }

/** Cambio contra el período anterior. null = no hay con qué comparar. */
export function delta(cur: number, prev: number | undefined | null): Delta | null {
  if (prev === undefined || prev === null) return null
  if (prev === 0) return cur > 0 ? { dir: 'new', pct: 0 } : null
  const pct = (cur - prev) / prev
  if (Math.abs(pct) < 0.005) return { dir: 'flat', pct: 0 }
  return { dir: pct > 0 ? 'up' : 'down', pct }
}

/** Resume una serie larga en `n` barritas (suma por tramo), para las líneas chicas. */
export function bucket(values: number[], n = 12): number[] {
  if (values.length <= n) return values.slice()
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const from = Math.floor((i * values.length) / n)
    const to = Math.floor(((i + 1) * values.length) / n)
    out.push(values.slice(from, to).reduce((a, b) => a + b, 0))
  }
  return out
}

/** Tope "lindo" para el eje vertical y sus marcas (0, 50, 100…). */
export function niceScale(max: number, ticks = 4): { max: number; ticks: number[] } {
  if (!(max > 0)) return { max: ticks, ticks: Array.from({ length: ticks + 1 }, (_, i) => i) }
  const rough = max / ticks
  const pow = Math.pow(10, Math.floor(Math.log10(rough)))
  const f = rough / pow
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow
  const top = Math.ceil(max / step) * step
  const out: number[] = []
  for (let v = 0; v <= top + step / 2; v += step) out.push(Math.round(v * 100) / 100)
  return { max: top, ticks: out }
}

export const DOW_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
export const DOW_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const DEVICE_LABEL: Record<string, string> = { celular: 'Celular', computadora: 'Computadora', tablet: 'Tablet' }

export const sourceLabel = (s: string) => SOURCE_LABEL[s] ?? s

/** Nombre legible de un bloque para las estadísticas. */
export function blockLabel(type: string, data: Record<string, unknown> | null | undefined): string {
  const d = data ?? {}
  const text = (k: string) => (typeof d[k] === 'string' ? (d[k] as string).trim() : '')
  switch (type) {
    case 'link': return text('title') || text('url').replace(/^https?:\/\//, '') || 'Link'
    case 'social': return 'Redes sociales'
    case 'products': return text('title') || 'Catálogo de productos'
    case 'payment': return text('title') || 'Botón de cobro'
    case 'form': return text('title') || 'Formulario de contacto'
    case 'text': return text('title') || 'Texto'
    case 'embed': return text('title') || 'Video o música'
    default: return 'Bloque'
  }
}

/** Mejor momento de la semana (el día y la hora con más visitas). */
export function peakHour(heat: PageStats['heat']): { dow: number; hour: number; visits: number } | null {
  let best: { dow: number; hour: number; visits: number } | null = null
  for (const h of heat) if (!best || h.visits > best.visits) best = h
  return best && best.visits > 0 ? best : null
}

/* ------------------------------ CSV ------------------------------ */

/** Una celda de CSV. Si empieza con = + - @ se le antepone ' para que Excel no la tome como fórmula. */
export function csvCell(v: unknown): string {
  // Los números con coma decimal y sin separador de miles, como los espera Excel en español.
  let s = typeof v === 'number' ? v.toLocaleString('es-AR', { useGrouping: false, maximumFractionDigits: 2 }) : String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export type CsvNames = { blocks: Record<string, string>; products: Record<string, string> }

/** CSV de todo el tablero (separador ; que es el que abre bien Excel en español). */
export function buildCsv(title: string, s: PageStats, names: CsvNames): string {
  const rows: unknown[][] = []
  const blank = () => rows.push([])
  const to = s.by_day.length ? s.by_day[s.by_day.length - 1].day : ''
  const from = s.by_day.length ? s.by_day[0].day : ''
  rows.push(['Publi-City', title], ['Período', `${from} a ${to}`, `${s.days} días`], ['Zona horaria', s.timezone])
  blank()
  rows.push(['Resumen'], ['Visitas', s.totals.visits], ['Visitantes', s.totals.visitors], ['Clics', s.totals.clicks])
  if (s.totals.contacts !== undefined) rows.push(['Contactos (toques en pedir)', s.totals.contacts])
  rows.push(['Formularios recibidos', s.totals.leads], ['Pedidos', s.totals.orders], ['Ventas cobradas', s.totals.revenue])
  blank()
  rows.push(['Por día'], ['Fecha', 'Visitas', 'Clics', 'Contactos', 'Formularios', 'Pedidos', 'Ventas'])
  for (const d of s.by_day) rows.push([d.day, d.visits, d.clicks, d.contacts ?? '', d.leads ?? '', d.orders, d.revenue])
  blank()
  rows.push(['Origen de las visitas'], ['Origen', 'Visitas', 'Pedidos', 'Ventas'])
  for (const x of s.by_source) rows.push([sourceLabel(x.source), x.visits, x.orders, x.revenue])
  blank()
  rows.push(['Bloques más tocados'], ['Bloque', 'Clics', 'Contactos'])
  for (const b of s.by_block) rows.push([names.blocks[b.block_id] ?? 'Bloque eliminado', b.clicks, b.contacts ?? ''])
  if (s.by_product?.length) {
    blank()
    rows.push(['Productos'], ['Producto', 'Vistas', 'Al carrito', 'Contactos'])
    for (const p of s.by_product) rows.push([names.products[p.product_id] ?? 'Producto eliminado', p.views, p.carts, p.contacts])
  }
  blank()
  rows.push(['Dispositivos'], ['Dispositivo', 'Visitas'])
  for (const d of s.devices) rows.push([DEVICE_LABEL[d.device] ?? d.device, d.visits])
  blank()
  rows.push(['Ciudades'], ['Ciudad', 'Visitas'])
  for (const c of s.cities) rows.push([c.city, c.visits])
  blank()
  rows.push(['Horarios'], ['Día', 'Hora', 'Visitas'])
  for (const h of [...s.heat].sort((a, b) => a.dow - b.dow || a.hour - b.hour)) rows.push([DOW_NAMES[h.dow - 1] ?? h.dow, h.hour, h.visits])
  return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n'
}
