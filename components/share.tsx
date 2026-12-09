'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { drawQr, qrSvg } from '@/lib/qr'

/**
 * Botón + ventana para compartir una página: QR (se puede descargar),
 * copiar el link y el menú de compartir del celular.
 * El QR lleva ?utm_source=qr para que en las estadísticas se vea cuántas visitas llegaron por ahí.
 */
export function ShareButton({
  url, name, variant = 'btn', label = 'QR y compartir',
}: {
  url: string
  name: string
  /** pp: botón redondo flotante de la página pública. btn: botón común del panel. */
  variant?: 'pp' | 'btn'
  label?: string
}) {
  const dlg = useRef<HTMLDialogElement>(null)
  const [opened, setOpened] = useState(false)
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function') }, [])

  const qrUrl = `${url}${url.includes('?') ? '&' : '?'}utm_source=qr`
  let svg = ''
  if (opened) {
    try { svg = qrSvg(qrUrl) } catch { svg = '' }
  }

  function open() {
    setOpened(true)
    setError('')
    dlg.current?.showModal()
  }
  const close = () => dlg.current?.close()

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Tu navegador no dejó copiar. Seleccioná el link y copialo a mano.')
    }
  }

  function download() {
    try {
      const canvas = document.createElement('canvas')
      drawQr(canvas, qrUrl, 1024)
      canvas.toBlob((blob) => {
        if (!blob) { setError('No pudimos crear la imagen.'); return }
        const a = document.createElement('a')
        const file = url.replace(/^https?:\/\//, '').replace(/[^\w.-]+/g, '-')
        a.href = URL.createObjectURL(blob)
        a.download = `qr-${file}.png`
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      }, 'image/png')
    } catch {
      setError('No pudimos crear la imagen.')
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: name, url })
    } catch {
      /* la persona canceló */
    }
  }

  return (
    <>
      {variant === 'pp' ? (
        <button type="button" className="pp-share" onClick={open} aria-label="Compartir esta página" title="Compartir">
          <Icon name="share" />
        </button>
      ) : (
        <button type="button" className="btn btn-sm" onClick={open}>
          <Icon name="qr" /><span>{label}</span>
        </button>
      )}

      <dialog
        ref={dlg}
        className="share-dlg"
        aria-label="Compartir"
        onClick={(e) => { if (e.target === dlg.current) close() }}
      >
        <div className="share-in">
          <div className="share-head">
            <h2>Compartir</h2>
            <button type="button" className="share-x" onClick={close} aria-label="Cerrar"><Icon name="x" /></button>
          </div>
          {name ? <p className="share-name">{name}</p> : null}
          {svg ? (
            <div className="share-qr" role="img" aria-label={`Código QR de ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
          ) : opened ? (
            <p className="share-err">No pudimos armar el código QR.</p>
          ) : null}
          <p className="share-url">{url.replace(/^https?:\/\//, '')}</p>
          <div className="share-actions">
            <button type="button" className="share-b" onClick={copy}><Icon name="copy" /><span>{copied ? 'Copiado' : 'Copiar link'}</span></button>
            <button type="button" className="share-b" onClick={download} disabled={!svg}><Icon name="download" /><span>Descargar QR</span></button>
            {canShare ? <button type="button" className="share-b" onClick={nativeShare}><Icon name="share" /><span>Compartir…</span></button> : null}
          </div>
          {error ? <p className="share-err" role="alert">{error}</p> : null}
        </div>
      </dialog>
    </>
  )
}
