'use client'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Icon } from '@/components/icons'
import { ShareButton } from '@/components/share'
import { int, money, pct } from '@/lib/format'
import {
  DEVICE_LABEL, DOW_NAMES, DOW_SHORT, bucket, buildCsv, delta, niceScale, peakHour, sourceLabel, type CsvNames, type Delta,
} from '@/lib/stats'
import type { PageStats } from '@/lib/types'

/* ------------------------------------------------------------------ */
/* Ayudas                                                              */
/* ------------------------------------------------------------------ */

type TipRow = { key?: string; label: string; value: string }
type TipState = { x: number; y: number; title: string; rows: TipRow[] }
type OnTip = (at: { x: number; y: number }, title: string, rows: TipRow[]) => void

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
/** 2026-12-09 → "9 dic" (sin pasar por husos horarios: la fecha ya viene en la zona de la página). */
function fmtDay(iso: string, withYear = false): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`
}
const num1 = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })

function Tip({ tip }: { tip: TipState | null }) {
  if (!tip) return null
  const vw = typeof window === 'undefined' ? 1200 : window.innerWidth
  const x = Math.min(Math.max(tip.x, 100), vw - 100)
  return (
    <div className="st-tip" role="tooltip" style={{ left: x, top: tip.y }}>
      <div className="st-tip-title">{tip.title}</div>
      {tip.rows.map((r, i) => (
        <div className="st-tip-row" key={i}>
          {r.key ? <i className="st-tip-key" style={{ background: r.key }} /> : null}
          <b>{r.value}</b>
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tarjetas de números                                                 */
/* ------------------------------------------------------------------ */

function DeltaLine({ d, versus }: { d: Delta | null; versus: string }) {
  if (!d) return <span className="st-delta st-flat">Sin datos para comparar</span>
  if (d.dir === 'new') return <span className="st-delta st-up"><Icon name="up" /><span>Nuevo {versus}</span></span>
  if (d.dir === 'flat') return <span className="st-delta st-flat"><span>Igual {versus}</span></span>
  const txt = `${d.dir === 'up' ? '+' : '−'}${pct(Math.abs(d.pct), Math.abs(d.pct) >= 0.1 ? 0 : 1)}`
  return (
    <span className={`st-delta ${d.dir === 'up' ? 'st-up' : 'st-down'}`}>
      <Icon name={d.dir === 'up' ? 'up' : 'down'} />
      <span><b>{txt}</b> {versus}</span>
    </span>
  )
}

function Spark({ values }: { values: number[] }) {
  const v = bucket(values, 12)
  if (v.length < 2 || !v.some((x) => x > 0)) return <span className="st-spark st-spark-empty" aria-hidden="true" />
  const W = 100, H = 28, max = Math.max(...v)
  const pts = v.map((y, i) => [(i / (v.length - 1)) * (W - 6) + 3, H - 3 - (y / max) * (H - 8)] as const)
  const last = pts[pts.length - 1]
  return (
    <svg className="st-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3" className="st-spark-dot" />
    </svg>
  )
}

function Tile({ label, value, foot, d, versus, series }: { label: string; value: string; foot?: string; d: Delta | null; versus: string; series?: number[] }) {
  return (
    <div className="st-tile">
      <div className="st-tile-label">{label}</div>
      <div className="st-tile-value">{value}</div>
      <DeltaLine d={d} versus={versus} />
      {foot ? <div className="st-tile-foot">{foot}</div> : null}
      {series ? <Spark values={series} /> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Visitas por día (líneas)                                            */
/* ------------------------------------------------------------------ */

function DayChart({ days, onTip, offTip }: { days: PageStats['by_day']; onTip: OnTip; offTip: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [w, setW] = useState(720)
  const [hi, setHi] = useState<number | null>(null)
  const [table, setTable] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setW(Math.max(260, Math.floor(el.getBoundingClientRect().width)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [table])

  const n = days.length
  const H = 250, m = { l: 40, r: 12, t: 12, b: 26 }
  const visits = days.map((d) => d.visits)
  const clicks = days.map((d) => d.clicks)
  const { max, ticks } = niceScale(Math.max(1, ...visits, ...clicks))
  const iw = w - m.l - m.r, ih = H - m.t - m.b
  const x = (i: number) => m.l + (n <= 1 ? iw / 2 : (i * iw) / (n - 1))
  const y = (v: number) => m.t + (1 - v / max) * ih
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const area = n ? `${line(visits)}L${x(n - 1).toFixed(1)} ${y(0)}L${x(0).toFixed(1)} ${y(0)}Z` : ''
  const nTicks = w < 480 ? 3 : 5
  const xt = n <= 1 ? [0] : Array.from(new Set(Array.from({ length: Math.min(nTicks, n) }, (_, k) => Math.round((k * (n - 1)) / (Math.min(nTicks, n) - 1)))))
  const yearly = n > 200

  function show(i: number) {
    const r = svg.current?.getBoundingClientRect()
    if (!r) return
    setHi(i)
    const d = days[i]
    onTip({ x: r.left + x(i), y: r.top + y(Math.max(d.visits, d.clicks)) }, fmtDay(d.day, true), [
      { key: 'var(--st-s1)', label: 'Visitas', value: int(d.visits) },
      { key: 'var(--st-s2)', label: 'Clics', value: int(d.clicks) },
      ...(d.contacts !== undefined ? [{ label: 'Pedidos por WhatsApp', value: int(d.contacts) }] : []),
      ...(d.leads ? [{ label: 'Formularios', value: int(d.leads) }] : []),
    ])
  }
  function hide() { setHi(null); offTip() }
  function pointer(e: PointerEvent<SVGRectElement>) {
    const r = svg.current?.getBoundingClientRect()
    if (!r || n === 0) return
    const px = e.clientX - r.left
    show(Math.min(n - 1, Math.max(0, Math.round(((px - m.l) / iw) * (n - 1)))))
  }
  function key(e: KeyboardEvent) {
    if (!n) return
    const cur = hi ?? n - 1
    const next = e.key === 'ArrowLeft' ? cur - 1 : e.key === 'ArrowRight' ? cur + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (e.key === 'Escape') { hide(); return }
    if (next === null) return
    e.preventDefault()
    show(Math.min(n - 1, Math.max(0, next)))
  }

  const sum = (k: 'visits' | 'clicks') => days.reduce((a, d) => a + d[k], 0)

  return (
    <div>
      <div className="st-head">
        <ul className="st-legend" aria-label="Referencias">
          <li><i className="st-key st-key1" />Visitas <b>{int(sum('visits'))}</b></li>
          <li><i className="st-key st-key2" />Clics <b>{int(sum('clicks'))}</b></li>
        </ul>
        <button type="button" className="btn btn-sm btn-ghost" aria-pressed={table} onClick={() => { hide(); setTable((t) => !t) }}>
          {table ? 'Ver gráfico' : 'Ver como tabla'}
        </button>
      </div>

      {table ? (
        <div className="st-tablewrap">
          <table className="st-table">
            <thead><tr><th>Fecha</th><th>Visitas</th><th>Clics</th>{days[0]?.contacts !== undefined ? <th>Pedidos por WhatsApp</th> : null}<th>Formularios</th></tr></thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.day}><td>{fmtDay(d.day, true)}</td><td>{int(d.visits)}</td><td>{int(d.clicks)}</td>{d.contacts !== undefined ? <td>{int(d.contacts)}</td> : null}<td>{int(d.leads ?? 0)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={box} className="st-chart">
          <svg
            ref={svg} width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" tabIndex={0}
            aria-label={`Visitas y clics por día, de ${days[0] ? fmtDay(days[0].day, true) : ''} a ${days[n - 1] ? fmtDay(days[n - 1].day, true) : ''}. Usá las flechas para recorrer los días.`}
            onKeyDown={key} onBlur={hide}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line className="st-grid" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} />
                <text className="st-ytick" x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{int(t)}</text>
              </g>
            ))}
            <line className="st-axis" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
            {xt.map((i, k) => (
              <text key={i} className="st-xtick" x={x(i)} y={H - 6} textAnchor={k === 0 && xt.length > 1 ? 'start' : k === xt.length - 1 && xt.length > 1 ? 'end' : 'middle'}>
                {fmtDay(days[i].day, yearly)}
              </text>
            ))}
            {n > 0 ? <path className="st-area1" d={area} /> : null}
            {n > 0 ? <path className="st-line st-line2" d={line(clicks)} /> : null}
            {n > 0 ? <path className="st-line st-line1" d={line(visits)} /> : null}
            {n > 0 && hi === null ? (
              <>
                <circle className="st-dot st-dot2" cx={x(n - 1)} cy={y(clicks[n - 1])} r="4" />
                <circle className="st-dot st-dot1" cx={x(n - 1)} cy={y(visits[n - 1])} r="4" />
              </>
            ) : null}
            {hi !== null ? (
              <g>
                <line className="st-cross" x1={x(hi)} x2={x(hi)} y1={m.t} y2={y(0)} />
                <circle className="st-dot st-dot2" cx={x(hi)} cy={y(clicks[hi])} r="4" />
                <circle className="st-dot st-dot1" cx={x(hi)} cy={y(visits[hi])} r="4" />
              </g>
            ) : null}
            <rect x={m.l} y={m.t} width={iw} height={ih} fill="transparent" onPointerMove={pointer} onPointerDown={pointer} onPointerLeave={hide} />
          </svg>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Barras ordenadas                                                    */
/* ------------------------------------------------------------------ */

type RItem = { key: string; label: string; sub?: string; value: number; color?: string; tip?: TipRow[] }

function RankedBars({ items, onTip, offTip, valueLabel = 'visitas', empty }: { items: RItem[]; onTip: OnTip; offTip: () => void; valueLabel?: string; empty: string }) {
  if (!items.length) return <p className="st-empty">{empty}</p>
  const max = Math.max(1, ...items.map((i) => i.value))
  const total = items.reduce((a, i) => a + i.value, 0)
  return (
    <ul className="st-rb">
      {items.map((it) => (
        <li
          key={it.key} className="st-rb-row"
          onPointerMove={(e) => onTip({ x: e.clientX, y: e.clientY - 4 }, it.label, it.tip ?? [{ label: valueLabel, value: int(it.value) }, ...(total ? [{ label: 'del total', value: pct(it.value / total, 0) }] : [])])}
          onPointerLeave={offTip}
        >
          <span className="st-rb-label" title={it.label}>
            {it.label}
            {it.sub ? <small>{it.sub}</small> : null}
          </span>
          <span className="st-rb-track">
            <span className="st-rb-bar" style={{ width: `${Math.max(1.5, (it.value / max) * 84)}%`, ...(it.color ? { background: it.color } : {}) }} />
            <span className="st-rb-val">{int(it.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------------------ */
/* Mapa de calor: día × hora                                           */
/* ------------------------------------------------------------------ */

function Heatmap({ heat, onTip, offTip }: { heat: PageStats['heat']; onTip: OnTip; offTip: () => void }) {
  const grid = useMemo(() => {
    const g = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
    for (const h of heat) if (h.dow >= 1 && h.dow <= 7 && h.hour >= 0 && h.hour <= 23) g[h.dow - 1][h.hour] += h.visits
    return g
  }, [heat])
  const max = Math.max(0, ...grid.flat())
  const peak = peakHour(heat)
  const level = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.min(5, Math.max(1, Math.ceil((v / max) * 5))))
  return (
    <div>
      <p className="st-peak">
        {peak ? <>Tu mejor momento: <b>{DOW_NAMES[peak.dow - 1]} a las {peak.hour} h</b> ({int(peak.visits)} {peak.visits === 1 ? 'visita' : 'visitas'}).</> : 'Todavía no hay visitas para marcar un mejor momento.'}
      </p>
      <div className="st-heat" role="img" aria-label={peak ? `Mapa de visitas por día y hora. El pico es el ${DOW_NAMES[peak.dow - 1]} a las ${peak.hour} horas.` : 'Mapa de visitas por día y hora, sin datos todavía.'}>
        {grid.map((row, d) => (
          <div className="st-heat-row" key={d}>
            <span className="st-heat-day">{DOW_SHORT[d]}</span>
            <div className="st-heat-cells">
              {row.map((v, h) => (
                <span
                  key={h} className={`st-cell st-h${level(v)}`}
                  onPointerMove={(e) => onTip({ x: e.clientX, y: e.clientY - 4 }, `${DOW_NAMES[d][0].toUpperCase()}${DOW_NAMES[d].slice(1)}, ${h} a ${h + 1} h`, [{ label: v === 1 ? 'visita' : 'visitas', value: int(v) }])}
                  onPointerLeave={offTip}
                />
              ))}
            </div>
          </div>
        ))}
        <div className="st-heat-row st-heat-hours" aria-hidden="true">
          <span className="st-heat-day" />
          <div className="st-heat-cells">
            {Array.from({ length: 24 }, (_, h) => <span key={h} className="st-heat-h">{h % 3 === 0 ? h : ''}</span>)}
          </div>
        </div>
      </div>
      <div className="st-scale" aria-hidden="true">
        <span>Menos</span>{[1, 2, 3, 4, 5].map((l) => <i key={l} className={`st-cell st-h${l}`} />)}<span>Más</span>
        <span className="st-scale-note">Horas del día, de 0 a 23</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dispositivos: una barra partida                                     */
/* ------------------------------------------------------------------ */

function Devices({ devices, onTip, offTip }: { devices: PageStats['devices']; onTip: OnTip; offTip: () => void }) {
  const total = devices.reduce((a, d) => a + d.visits, 0)
  if (!total) return <p className="st-empty">Todavía no hay visitas.</p>
  return (
    <div>
      <div className="st-seg" role="img" aria-label={`Dispositivos: ${devices.map((d) => `${DEVICE_LABEL[d.device] ?? d.device} ${pct(d.visits / total, 0)}`).join(', ')}`}>
        {devices.map((d, i) => {
          const share = d.visits / total
          return (
            <span
              key={d.device} className={`st-part st-part${(i % 3) + 1}`} style={{ flexGrow: d.visits }}
              onPointerMove={(e) => onTip({ x: e.clientX, y: e.clientY - 4 }, DEVICE_LABEL[d.device] ?? d.device, [{ label: 'visitas', value: int(d.visits) }, { label: 'del total', value: pct(share, 0) }])}
              onPointerLeave={offTip}
            >
              {share >= 0.14 ? pct(share, 0) : ''}
            </span>
          )
        })}
      </div>
      <ul className="st-legend st-legend-col">
        {devices.map((d, i) => <li key={d.device}><i className={`st-sw st-part${(i % 3) + 1}`} />{DEVICE_LABEL[d.device] ?? d.device} <b>{int(d.visits)}</b></li>)}
      </ul>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tablero                                                             */
/* ------------------------------------------------------------------ */

const FUNNEL = [
  ['visits', 'Entraron a tu página'],
  ['view_item', 'Abrieron un producto'],
  ['add_to_cart', 'Lo sumaron al carrito'],
  ['begin_checkout', 'Empezaron el pedido'],
  ['purchases', 'Compraron'],
] as const

export function StatsDashboard({ stats, title, slug, url, names }: { stats: PageStats; title: string; slug: string; url: string; names: CsvNames }) {
  const [tip, setTip] = useState<TipState | null>(null)
  const onTip: OnTip = (at, t, rows) => setTip({ x: at.x, y: at.y, title: t, rows })
  const offTip = () => setTip(null)

  const t = stats.totals, p = stats.previous
  const versus = `vs. ${stats.days === 1 ? 'el día' : `${stats.days} días`} anteriores`
  const by = stats.by_day
  const series = (k: 'visits' | 'clicks' | 'contacts' | 'leads' | 'orders') => by.map((d) => Number(d[k] ?? 0))
  const hasContacts = t.contacts !== undefined
  const hasOrders = t.orders > 0 || p.orders > 0
  const noData = t.visits === 0 && t.clicks === 0 && t.leads === 0 && !(t.contacts ?? 0) && t.orders === 0

  const sources: RItem[] = stats.by_source.map((s) => ({
    key: s.source, label: sourceLabel(s.source), value: s.visits,
    tip: [{ label: 'visitas', value: int(s.visits) }, ...(s.orders ? [{ label: 'pedidos', value: int(s.orders) }, { label: 'cobrado', value: money(s.revenue) }] : [])],
  }))
  const blocks: RItem[] = stats.by_block.slice(0, 10).map((b) => {
    const total = b.clicks + (b.contacts ?? 0)
    return {
      key: b.block_id, label: names.blocks[b.block_id] ?? 'Bloque eliminado', value: total,
      sub: stats.totals.visits ? `${pct(total / stats.totals.visits, 0)} de las visitas` : undefined,
      tip: [{ label: 'clics', value: int(b.clicks) }, ...(b.contacts ? [{ label: 'toques en pedir', value: int(b.contacts) }] : [])],
    }
  })
  const funnel = stats.funnel
  const funnelRows: RItem[] = FUNNEL.map(([k, label], i) => ({
    key: k, label, value: funnel[k], color: `var(--st-o${i + 1})`,
    sub: k === 'visits' || !funnel.visits ? undefined : `${pct(funnel[k] / funnel.visits, funnel[k] / funnel.visits < 0.1 ? 1 : 0)} de las visitas`,
  }))
  const showFunnel = funnel.view_item + funnel.add_to_cart + funnel.begin_checkout + funnel.purchases > 0
  const cities: RItem[] = stats.cities.map((c) => ({ key: c.city, label: c.city, value: c.visits }))

  function download() {
    const csv = buildCsv(title, stats, names)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `estadisticas-${slug}-${stats.days}-dias.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  if (noData) {
    return (
      <div className="st">
        <section className="card pad st-emptycard">
          <h2 className="card-title">Todavía no hay datos en este período</h2>
          <p className="hint">Cuando alguien entre a tu página, vas a ver acá cuánta gente llega, de dónde y qué toca. Para empezar, compartí tu link o pegá el código QR en tu local.</p>
          <div className="row"><ShareButton url={url} name={title} label="QR y compartir" /></div>
        </section>
      </div>
    )
  }

  return (
    <div className="st" onPointerLeave={offTip}>
      <Tip tip={tip} />

      <section className="st-tiles" aria-label="Resumen">
        <Tile label="Visitas" value={int(t.visits)} d={delta(t.visits, p.visits)} versus={versus} series={series('visits')} />
        <Tile label="Visitantes" value={int(t.visitors)} d={delta(t.visitors, p.visitors)} versus={versus} foot="Cada persona cuenta una vez por día" />
        <Tile label="Clics" value={int(t.clicks)} d={delta(t.clicks, p.clicks)} versus={versus} series={series('clicks')} foot={t.visits ? `${num1(t.clicks / t.visits)} por visita` : undefined} />
        {hasContacts ? <Tile label="Pedidos por WhatsApp" value={int(t.contacts ?? 0)} d={delta(t.contacts ?? 0, p.contacts)} versus={versus} series={series('contacts')} foot="Toques en el botón de pedir" /> : null}
        <Tile label="Formularios" value={int(t.leads)} d={delta(t.leads, p.leads)} versus={versus} series={series('leads')} foot="Mensajes que te dejaron" />
        {hasOrders ? <Tile label="Pedidos" value={int(t.orders)} d={delta(t.orders, p.orders)} versus={versus} series={series('orders')} /> : null}
        {hasOrders ? <Tile label="Cobrado" value={money(t.revenue)} d={delta(t.revenue, p.revenue)} versus={versus} /> : null}
      </section>

      <section className="card pad st-card" aria-label="Visitas por día">
        <h2 className="card-title">Visitas y clics por día</h2>
        <DayChart days={by} onTip={onTip} offTip={offTip} />
      </section>

      <div className="st-grid2">
        <section className="card pad st-card" aria-label="Origen de las visitas">
          <h2 className="card-title">De dónde llegan</h2>
          <p className="hint">Instagram y TikTok se detectan solos. Para el resto, el QR y los links con <span className="mono">?utm_source=</span> quedan identificados.</p>
          <RankedBars items={sources} onTip={onTip} offTip={offTip} empty="Todavía no hay visitas." />
        </section>
        <section className="card pad st-card" aria-label="Qué tocan">
          <h2 className="card-title">Qué es lo más tocado</h2>
          <p className="hint">Clics por bloque. Los botones de pedir por WhatsApp también suman.</p>
          <RankedBars items={blocks} onTip={onTip} offTip={offTip} valueLabel="clics" empty="Todavía nadie tocó nada." />
        </section>
      </div>

      {stats.by_product?.length ? (
        <section className="card pad st-card" aria-label="Productos">
          <h2 className="card-title">Productos</h2>
          <div className="st-tablewrap">
            <table className="st-table">
              <thead><tr><th>Producto</th><th>Lo abrieron</th><th>Al carrito</th><th>Tocaron pedir</th></tr></thead>
              <tbody>
                {stats.by_product.map((r) => (
                  <tr key={r.product_id}><td>{names.products[r.product_id] ?? 'Producto eliminado'}</td><td>{int(r.views)}</td><td>{int(r.carts)}</td><td>{int(r.contacts)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {showFunnel ? (
        <section className="card pad st-card" aria-label="Embudo de compra">
          <h2 className="card-title">Del vistazo a la compra</h2>
          <RankedBars items={funnelRows} onTip={onTip} offTip={offTip} valueLabel="personas" empty="" />
        </section>
      ) : null}

      <section className="card pad st-card" aria-label="Horarios">
        <h2 className="card-title">Cuándo te visitan</h2>
        <Heatmap heat={stats.heat} onTip={onTip} offTip={offTip} />
      </section>

      <div className="st-grid2">
        <section className="card pad st-card" aria-label="Dispositivos">
          <h2 className="card-title">Desde qué dispositivo</h2>
          <Devices devices={stats.devices} onTip={onTip} offTip={offTip} />
        </section>
        <section className="card pad st-card" aria-label="Ciudades">
          <h2 className="card-title">Ciudades</h2>
          <RankedBars items={cities} onTip={onTip} offTip={offTip} empty="Todavía no tenemos ciudades para mostrar." />
        </section>
      </div>

      <section className="card pad st-export" aria-label="Exportar">
        <div>
          <h2 className="card-title">Llevate los números</h2>
          <p className="hint">Un archivo CSV con todo lo de esta pantalla, listo para abrir en Excel o Google Sheets.</p>
        </div>
        <button type="button" className="btn" onClick={download}><Icon name="download" /><span>Descargar CSV</span></button>
      </section>
    </div>
  )
}
