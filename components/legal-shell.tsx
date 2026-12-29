import Link from 'next/link'
import { Wordmark } from '@/components/logo'
import { LEGAL, type LegalSection } from '@/lib/legal'

export function LegalShell({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <div className="legal-shell">
      <header className="wrap home-nav">
        <Wordmark />
        <Link className="btn btn-ghost btn-sm" href="/">Volver al inicio</Link>
      </header>
      <main className="legal wrap">
        <p className="eyebrow">Publi-City</p>
        <h1 className="legal-h1">{title}</h1>
        <p className="legal-meta">Última actualización: {LEGAL.actualizado}</p>
        <p className="legal-intro">{intro}</p>
        {sections.map((s, i) => (
          <section key={s.h} className="legal-sec">
            <h2>{i + 1}. {s.h}</h2>
            {s.p.map((t) => <p key={t}>{t}</p>)}
          </section>
        ))}
        <p className="legal-meta">
          ¿Dudas? Escribinos a <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </main>
      <footer className="wrap lp-foot">
        <span className="muted">© {new Date().getFullYear()} Publi-City</span>
        <nav className="row" aria-label="Legales">
          <Link href="/terminos">Términos</Link>
          <Link href="/privacidad">Privacidad</Link>
        </nav>
      </footer>
    </div>
  )
}

/** Línea que identifica a quien opera el servicio; solo se muestra si está completa en lib/legal.ts. */
export function titularLine(): string {
  if (!LEGAL.titular) return ''
  return ` Publi-City es operada por ${LEGAL.titular}${LEGAL.cuit ? ` (CUIT ${LEGAL.cuit})` : ''}.`
}
