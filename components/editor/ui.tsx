'use client'
import { useRef, useState, type ReactNode } from 'react'
import { Icon } from '@/components/icons'
import { IMAGE_ACCEPT, uploadPageImage } from '@/lib/image-upload'
import { mediaUrl } from '@/lib/site'

/** Campo con su etiqueta: la etiqueta envuelve al control, así los lectores de pantalla los unen solos. */
export function Field({ label, hint, children, className = '' }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  )
}

export function Check({ checked, onChange, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      <span>{children}</span>
    </label>
  )
}

export function IconBtn({ label, icon, onClick, disabled, danger }: { label: string; icon: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" className={`ed-ib ${danger ? 'is-danger' : ''}`} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Icon name={icon} />
    </button>
  )
}

/** Tarjeta que se abre y se cierra (la usan los bloques y los productos). */
export function Fold({
  open, onToggle, lead, title, sub, warn, actions, children, off,
}: {
  open: boolean
  onToggle: () => void
  lead: ReactNode
  title: ReactNode
  sub?: ReactNode
  warn?: string | null
  actions?: ReactNode
  children: ReactNode
  off?: boolean
}) {
  return (
    <section className={`ed-fold ${open ? 'is-open' : ''} ${off ? 'is-off' : ''}`}>
      <div className="ed-fold-h">
        <button type="button" className="ed-fold-t" aria-expanded={open} onClick={onToggle}>
          {lead}
          <span className="ed-fold-tt">
            <b>{title}</b>
            {sub ? <span>{sub}</span> : null}
          </span>
          {warn && !open ? <span className="ed-warn-dot" title={warn} aria-label={warn} /> : null}
          <Icon name={open ? 'up' : 'down'} className="i ed-chev" />
        </button>
        {actions ? <div className="ed-fold-a">{actions}</div> : null}
      </div>
      {open ? <div className="ed-fold-b">{warn ? <p className="ed-warn" role="status">{warn}</p> : null}{children}</div> : null}
    </section>
  )
}

/** Foto con vista previa, botón para subir y para quitar. */
export function ImageField({
  pageId, path, onChange, label, round, maxSide, fallback,
}: {
  pageId: string
  path: string | null
  onChange: (path: string | null) => void
  label: string
  round?: boolean
  maxSide?: number
  fallback?: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const url = mediaUrl(path)

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange(await uploadPageImage(pageId, file, maxSide))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos subir la foto.')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="ed-img">
      <div className={`ed-img-box ${round ? 'is-round' : ''}`} aria-hidden="true">
        {url ? <img src={url} alt="" /> : fallback ?? <Icon name="image" className="i ed-img-ph" />}
      </div>
      <div className="ed-img-side">
        <span className="label">{label}</span>
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            <Icon name="upload" />
            <span>{busy ? 'Subiendo…' : url ? 'Cambiar foto' : 'Subir foto'}</span>
          </button>
          {url ? <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange(null)} disabled={busy}>Quitar</button> : null}
        </div>
        {error ? <span className="hint err" role="alert">{error}</span> : null}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
    </div>
  )
}
