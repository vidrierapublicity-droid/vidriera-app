'use client'
import { useId } from 'react'
import { Check, Field, ImageField } from '@/components/editor/ui'
import { FONTS, GRADIENT_PRESETS, HEX, SHAPES, THEMES, resolveTheme } from '@/lib/themes'
import { initials } from '@/lib/format'
import { cleanPixelInput, isValidPixel } from '@/lib/pixels'
import type { EDoc, Plan } from '@/lib/editor'
import type { Design, PageSettings } from '@/lib/types'

/* ---------------- Perfil (arriba de la lista de bloques) ---------------- */
export function ProfilePanel({
  pageId, doc, onChange,
}: {
  pageId: string
  doc: Pick<EDoc, 'name' | 'bio' | 'location' | 'avatar_path'>
  onChange: (partial: Partial<Pick<EDoc, 'name' | 'bio' | 'location' | 'avatar_path'>>) => void
}) {
  return (
    <section className="card pad stack" aria-label="Perfil">
      <h2 className="cc-title">Tu perfil</h2>
      <ImageField
        pageId={pageId} path={doc.avatar_path} label="Foto de perfil" round maxSide={512}
        onChange={(avatar_path) => onChange({ avatar_path })}
        fallback={<span className="ed-initials">{initials(doc.name)}</span>}
      />
      <div className="grid-f">
        <Field label="Nombre">
          <input className="input" value={doc.name} maxLength={60} onChange={(e) => onChange({ name: e.target.value })} />
        </Field>
        <Field label="Ubicación">
          <input className="input" value={doc.location} maxLength={60} placeholder="Ej: Rosario, Santa Fe" onChange={(e) => onChange({ location: e.target.value })} />
        </Field>
      </div>
      <Field label={<>Descripción <span className="muted">{doc.bio.length}/160</span></>}>
        <textarea className="textarea" rows={2} value={doc.bio} maxLength={160} onChange={(e) => onChange({ bio: e.target.value })} />
      </Field>
    </section>
  )
}

/* ---------------- Diseño ---------------- */
const ACCENTS = ['#FF5B22', '#E63946', '#F4A261', '#2A9D8F', '#2F5BD3', '#7B2CBF', '#E91E8C', '#111111']

function Seg<T extends string>({
  label, value, options, onChange,
}: {
  label: string
  value: T | null | undefined
  options: { value: T | null; label: string }[]
  onChange: (v: T | null) => void
}) {
  const id = useId()
  return (
    <div className="field">
      <span className="label" id={id}>{label}</span>
      <div className="ed-seg" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" className="ed-seg-b" aria-pressed={(value ?? null) === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const BG_KEYS = ['bgKind', 'bgColor', 'bgColor2', 'bgAngle', 'bgImage', 'bgDim', 'bgText'] as const
const pickBg = (d: Design): Design => Object.fromEntries(BG_KEYS.filter((k) => d[k] !== undefined).map((k) => [k, d[k]])) as Design

const ANGLES = [{ value: '180', label: 'Arriba a abajo' }, { value: '160', label: 'Diagonal' }, { value: '90', label: 'Izquierda a derecha' }]

function BackgroundPanel({ pageId, plan, design, patch }: { pageId: string; plan: Plan; design: Design; patch: (partial: Partial<Design>) => void }) {
  const kind = design.bgKind ?? null
  const color = (v: string | null | undefined, fallback: string) => (v && HEX.test(v) ? v : fallback)
  const choose = (next: Design['bgKind']) => {
    if (next === 'color') patch({ bgKind: 'color', bgColor: color(design.bgColor, '#F3E9DC') })
    else if (next === 'gradient') patch({ bgKind: 'gradient', bgColor: color(design.bgColor, GRADIENT_PRESETS[0].a), bgColor2: color(design.bgColor2, GRADIENT_PRESETS[0].b), bgAngle: design.bgAngle ?? 160 })
    else if (next === 'image') patch({ bgKind: 'image', bgDim: design.bgDim ?? 30, bgText: design.bgText ?? 'claro' })
    else patch({ bgKind: null })
  }
  return (
    <section className="card pad stack" aria-label="Fondo">
      <div>
        <h2 className="cc-title">Fondo</h2>
        <p className="cc-sub">Un color, un degradé o una foto detrás de tu página. Los textos se ajustan solos para que se lean bien.</p>
      </div>
      <Seg
        label="Tipo de fondo" value={kind}
        options={[{ value: null, label: 'Del tema' }, { value: 'color', label: 'Color' }, { value: 'gradient', label: 'Degradé' }, { value: 'image', label: 'Foto' }]}
        onChange={choose}
      />

      {kind === 'color' ? (
        <div className="field">
          <span className="label">Color</span>
          <input className="ed-color" type="color" aria-label="Color de fondo" value={color(design.bgColor, '#F3E9DC')} onChange={(e) => patch({ bgColor: e.target.value.toUpperCase() })} />
        </div>
      ) : null}

      {kind === 'gradient' ? (
        <>
          <div className="field">
            <span className="label">Combinaciones</span>
            <div className="ed-accents">
              {GRADIENT_PRESETS.map((g) => (
                <button
                  key={g.label} type="button" className="ed-accent" aria-label={`Degradé ${g.label}`} title={g.label}
                  style={{ background: `linear-gradient(135deg,${g.a},${g.b})` }}
                  aria-pressed={design.bgColor?.toLowerCase() === g.a.toLowerCase() && design.bgColor2?.toLowerCase() === g.b.toLowerCase()}
                  onClick={() => patch({ bgColor: g.a, bgColor2: g.b })}
                />
              ))}
            </div>
          </div>
          <div className="grid-f">
            <div className="field">
              <span className="label">Color de arriba</span>
              <input className="ed-color" type="color" aria-label="Primer color del degradé" value={color(design.bgColor, GRADIENT_PRESETS[0].a)} onChange={(e) => patch({ bgColor: e.target.value.toUpperCase() })} />
            </div>
            <div className="field">
              <span className="label">Color de abajo</span>
              <input className="ed-color" type="color" aria-label="Segundo color del degradé" value={color(design.bgColor2, GRADIENT_PRESETS[0].b)} onChange={(e) => patch({ bgColor2: e.target.value.toUpperCase() })} />
            </div>
          </div>
          <Seg label="Dirección" value={String(design.bgAngle ?? 160)} options={ANGLES} onChange={(v) => { if (v) patch({ bgAngle: Number(v) }) }} />
        </>
      ) : null}

      {kind === 'image' ? (
        <>
          <ImageField pageId={pageId} path={design.bgImage ?? null} label="Foto de fondo" maxSide={1600} onChange={(bgImage) => patch({ bgImage })} />
          {plan === 'inicial' ? <p className="hint">La foto de fondo es de los planes Pro y Negocio. Con el plan Inicial se muestra el fondo del tema.</p> : null}
          <div className="field">
            <label className="label" htmlFor="bg-dim">Oscurecer la foto <span className="muted">{design.bgDim ?? 30}%</span></label>
            <input id="bg-dim" type="range" min={0} max={60} step={5} value={design.bgDim ?? 30} onChange={(e) => patch({ bgDim: Number(e.target.value) })} />
          </div>
          <Seg
            label="Color del texto" value={design.bgText ?? 'claro'}
            options={[{ value: 'claro', label: 'Claro' }, { value: 'oscuro', label: 'Oscuro' }]}
            onChange={(v) => { if (v) patch({ bgText: v }) }}
          />
        </>
      ) : null}
    </section>
  )
}

export function DesignPanel({ pageId, plan, design, onChange }: { pageId: string; plan: Plan; design: Design; onChange: (d: Design) => void }) {
  const current = resolveTheme(design)
  const themeKey = design.theme && THEMES[design.theme] ? design.theme : 'vidrio'
  const patch = (partial: Partial<Design>) => onChange({ ...design, ...partial })

  return (
    <div className="stack">
      <section className="card pad stack" aria-label="Tema">
        <div>
          <h2 className="cc-title">Tema</h2>
          <p className="cc-sub">Cambia colores, tipografía y forma de todo. Después podés ajustar detalles.</p>
        </div>
        <div className="ed-themes">
          {Object.entries(THEMES).map(([key, t]) => (
            <button
              key={key} type="button" className="ed-theme" aria-pressed={themeKey === key}
              // Al elegir un tema se limpian los ajustes sueltos (menos el fondo propio), para que se vea tal cual fue pensado.
              onClick={() => onChange({ theme: key, ...pickBg(design) })}
            >
              <span className="ed-theme-sw" style={{ background: t.bg }} aria-hidden="true">
                <i className="ed-theme-dot" style={{ background: t.accent }} />
                <i className="ed-theme-bar" style={{ background: t.btn, border: t.border, borderRadius: SHAPES[t.shape].btn > 20 ? 99 : SHAPES[t.shape].btn }} />
                <i className="ed-theme-bar is-short" style={{ background: t.card, border: t.border, borderRadius: SHAPES[t.shape].btn > 20 ? 99 : SHAPES[t.shape].btn }} />
              </span>
              <span className="ed-theme-name">{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      <BackgroundPanel pageId={pageId} plan={plan} design={design} patch={patch} />

      <section className="card pad stack" aria-label="Personalizar">
        <h2 className="cc-title">Personalizar</h2>

        <div className="field">
          <span className="label">Color de acento <span className="muted">botones destacados y detalles</span></span>
          <div className="ed-accents">
            {ACCENTS.map((c) => (
              <button
                key={c} type="button" className="ed-accent" style={{ background: c }} aria-label={`Acento ${c}`}
                aria-pressed={design.accent?.toLowerCase() === c.toLowerCase()} onClick={() => patch({ accent: c })}
              />
            ))}
            <input
              className="ed-color" type="color" aria-label="Elegir otro color" value={design.accent && /^#[0-9a-fA-F]{6}$/.test(design.accent) ? design.accent : current.accent}
              onChange={(e) => patch({ accent: e.target.value.toUpperCase() })}
            />
            {design.accent ? <button type="button" className="btn btn-sm btn-ghost" onClick={() => patch({ accent: null })}>Usar el del tema</button> : null}
          </div>
        </div>

        <Seg
          label="Forma de los botones" value={design.shape}
          options={[{ value: null, label: 'Del tema' }, ...Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.label }))]}
          onChange={(shape) => patch({ shape })}
        />
        <Seg
          label="Estilo de los botones" value={design.style}
          options={[{ value: null, label: 'Del tema' }, { value: 'solido', label: 'Sólido' }, { value: 'contorno', label: 'Contorno' }, { value: 'sombra', label: 'Sombra' }]}
          onChange={(style) => patch({ style })}
        />
        <Seg
          label="Tipografía" value={design.font}
          options={[{ value: null, label: 'Del tema' }, ...Object.entries(FONTS).map(([value, f]) => ({ value, label: f.label }))]}
          onChange={(font) => patch({ font })}
        />
      </section>
    </div>
  )
}

/* ---------------- Ajustes ---------------- */
export function SettingsPanel({ settings, plan, onChange }: { settings: PageSettings; plan: Plan; onChange: (partial: Partial<PageSettings>) => void }) {
  const cuotas = Number(settings.cuotas ?? 0)
  const cuotaOptions = Array.from(new Set([0, 3, 6, 12, cuotas])).sort((a, b) => a - b)
  return (
    <div className="stack">
      <section className="card pad stack" aria-label="Pedidos">
        <div>
          <h2 className="cc-title">Pedidos y contacto</h2>
          <p className="cc-sub">Los pedidos de tus productos te llegan por WhatsApp.</p>
        </div>
        <Field label="Tu WhatsApp" hint="Con código de país, sin + ni espacios. Ejemplo en Argentina: 5491155551234.">
          <input
            className="input" inputMode="tel" value={settings.whatsapp ?? ''} maxLength={20} placeholder="5491155551234"
            onChange={(e) => onChange({ whatsapp: e.target.value })}
            onBlur={(e) => onChange({ whatsapp: e.target.value.replace(/\D/g, '') })}
          />
        </Field>
        <Field label="Cuotas sin interés" hint="Se muestra en cada producto. Elegí “No mostrar” si no ofrecés cuotas.">
          <select className="select" value={cuotas} onChange={(e) => onChange({ cuotas: Number(e.target.value) })}>
            {cuotaOptions.map((n) => <option key={n} value={n}>{n <= 1 ? 'No mostrar' : `${n} cuotas`}</option>)}
          </select>
        </Field>
      </section>

      <section className="card pad stack" aria-label="Buscadores">
        <div>
          <h2 className="cc-title">Cómo aparece en Google y al compartir</h2>
          <p className="cc-sub">Si lo dejás vacío, usamos tu nombre y tu descripción.</p>
        </div>
        <Field label={<>Título <span className="muted">{(settings.seoTitle ?? '').length}/60</span></>}>
          <input className="input" value={settings.seoTitle ?? ''} maxLength={60} onChange={(e) => onChange({ seoTitle: e.target.value })} />
        </Field>
        <Field label={<>Descripción <span className="muted">{(settings.seoDesc ?? '').length}/160</span></>}>
          <textarea className="textarea" rows={2} value={settings.seoDesc ?? ''} maxLength={160} onChange={(e) => onChange({ seoDesc: e.target.value })} />
        </Field>
      </section>

      <section className="card pad stack" aria-label="Seguimiento">
        <div>
          <h2 className="cc-title">Píxeles de seguimiento</h2>
          <p className="cc-sub">Medí tus anuncios y armá audiencias con Meta, Google y TikTok. Se cargan solo en tu página publicada.</p>
        </div>
        {plan === 'inicial' ? <p className="hint">Disponible en los planes Pro y Negocio.</p> : null}
        {([
          ['meta', 'metaPixel', 'Píxel de Meta (Facebook e Instagram)', '1234567890123456', 'Solo los números. Lo encontrás en el Administrador de eventos de Meta.'],
          ['ga4', 'ga4Id', 'Google Analytics 4', 'G-XXXXXXXXXX', 'El ID de medición empieza con G-.'],
          ['tiktok', 'tiktokPixel', 'Píxel de TikTok', 'C1ABC2DEF3GHI4JKL5MN', 'Lo encontrás en TikTok Ads, en Eventos.'],
        ] as const).map(([kind, key, label, ph, hint]) => {
          const value = String(settings[key] ?? '')
          const bad = value !== '' && !isValidPixel(kind, value)
          return (
            <Field key={key} label={label} hint={bad ? <span className="px-bad">Ese ID no parece válido: no se va a cargar. {hint}</span> : hint}>
              <input
                className="input" value={value} maxLength={400} placeholder={ph} disabled={plan === 'inicial'} autoCapitalize="off" spellCheck={false}
                aria-invalid={bad || undefined}
                onChange={(e) => onChange({ [key]: e.target.value } as Partial<PageSettings>)}
                onBlur={(e) => onChange({ [key]: cleanPixelInput(kind, e.target.value) } as Partial<PageSettings>)}
              />
            </Field>
          )
        })}
        <p className="hint">Vos sos responsable de usar estos servicios según la ley y de avisar a tus visitas, por ejemplo en tu política de privacidad.</p>
      </section>

      <section className="card pad stack" aria-label="Marca">
        <h2 className="cc-title">Marca Publi-City</h2>
        <Check checked={Boolean(settings.hideBrand) && plan !== 'inicial'} disabled={plan === 'inicial'} onChange={(hideBrand) => onChange({ hideBrand })}>
          Ocultar “Hecho con Publi-City” al final de la página
        </Check>
        {plan === 'inicial' ? <p className="hint">Disponible en los planes Pro y Negocio.</p> : null}
      </section>
    </div>
  )
}
