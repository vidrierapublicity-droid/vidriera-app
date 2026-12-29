import Link from 'next/link'
import { HomeDemo } from '@/components/home-demo'
import { Icon } from '@/components/icons'
import { Wordmark } from '@/components/logo'
import { getUser } from '@/lib/auth'
import { publicHost } from '@/lib/site'
import { PLAN_PRICE } from '@/lib/billing'
import { money } from '@/lib/format'

const STEPS = [
  { n: '1', t: 'Creá tu cuenta', d: 'Con tu email y el nombre de tu marca. En un minuto tenés tu link: ' },
  { n: '2', t: 'Cargá lo tuyo', d: 'Tus links, tus redes, tus productos con foto y precio. Elegís el diseño y ves cómo queda mientras lo armás.' },
  { n: '3', t: 'Compartilo', d: 'Ponelo en la bio de Instagram o TikTok y mandalo por WhatsApp. Los pedidos te llegan por WhatsApp.' },
]

const FEATURES = [
  { icon: 'link', t: 'Un link para todo', d: 'Botones a tu tienda, tu carta, tu agenda o lo que quieras, con tus redes arriba.' },
  { icon: 'bag', t: 'Catálogo con fotos', d: 'Productos con precio, descuento, stock y descripción. Se ve bien en cualquier celular.' },
  { icon: 'chat', t: 'Pedidos por WhatsApp', d: 'Cada producto tiene su botón. La persona te escribe con el pedido ya armado.' },
  { icon: 'mail', t: 'Formularios de contacto', d: 'Para consultas, presupuestos o reservas. Lo que te dejan aparece en tu panel.' },
  { icon: 'palette', t: 'Diseños para elegir', d: 'Seis temas, tus colores, tu tipografía y un fondo propio: color, degradé o tu foto. Tu página no se parece a la de nadie más.' },
  { icon: 'play', t: 'Videos y música', d: 'Mostrá un video de YouTube o Vimeo, o tu música de Spotify, sin que la gente salga de tu página.' },
  { icon: 'qr', t: 'QR para tu local', d: 'Descargá el código QR de tu página para pegarlo en la vidriera, el mostrador o tus envases.' },
  { icon: 'users', t: 'Todas tus redes', d: 'Instagram, TikTok, WhatsApp, X, LinkedIn, Spotify, Mercado Libre y más de una docena en una fila.' },
  { icon: 'chart', t: 'Estadísticas', d: 'Cuánta gente entra, qué toca y desde dónde llega: Instagram, TikTok, WhatsApp o Google.' },
]

const PLANS = [
  { name: 'Inicial', tag: 'Para empezar', price: 'Gratis', per: 'para siempre', items: ['1 página', 'Hasta 5 productos', 'Estadísticas del último mes', 'Formularios y pedidos por WhatsApp'] },
  { name: 'Pro', tag: 'Para vender más', price: money(PLAN_PRICE.pro), per: 'por mes', hot: true, items: ['Hasta 3 páginas', 'Productos sin límite', 'Estadísticas de 6 meses', 'Foto de fondo propia', 'Dominio propio y píxeles de Meta, Google y TikTok', 'Sin la marca Publi-City'] },
  { name: 'Negocio', tag: 'Para varias marcas', price: money(PLAN_PRICE.negocio), per: 'por mes', items: ['Hasta 10 páginas', 'Productos sin límite', 'Estadísticas de 1 año', 'Foto de fondo propia', 'Un dominio propio por página y píxeles de Meta, Google y TikTok', 'Sin la marca Publi-City'] },
]

const FAQ = [
  { q: '¿Cuánto cuesta?', a: `Empezar es gratis y arrancás con 14 días del plan Pro para probar todo. Después tu cuenta pasa al plan Inicial, que es gratis y tiene 1 página y hasta 5 productos. Pro cuesta ${money(PLAN_PRICE.pro)} por mes y Negocio ${money(PLAN_PRICE.negocio)} por mes (pesos argentinos). Se pagan con Mercado Pago (tarjeta, dinero en cuenta o efectivo) o por transferencia, por 1, 3, 6 o 12 meses: sin débito automático y sin permanencia.` },
  { q: '¿Necesito tener un dominio propio?', a: 'No. Tu página vive en tu propio link, con tu nombre. Si más adelante querés usar tu propio dominio (por ejemplo www.micafe.com.ar), podés conectarlo desde el panel con los planes Pro y Negocio.' },
  { q: '¿Cómo recibo los pedidos?', a: 'Por WhatsApp. Cargás tu número una vez y cada producto tiene un botón que te abre el chat con el pedido escrito. El cobro online con Mercado Pago está en camino.' },
  { q: '¿Puedo cambiar el diseño cuando quiera?', a: 'Sí, las veces que quieras. Los cambios se publican al instante y los ves en vivo mientras los hacés.' },
  { q: '¿Qué pasa si me equivoco con el link?', a: 'Podés cambiarlo desde tu panel cuando quieras. Elegí uno corto y fácil de decir en voz alta.' },
]

// Portada pública. Todo lo que dice acá existe hoy en el producto; lo que viene está marcado como "pronto".
export default async function Home() {
  const user = await getUser()
  const host = publicHost()
  return (
    <div className="home">
      <header className="wrap home-nav">
        <Wordmark />
        <nav className="lp-links" aria-label="Secciones">
          <a href="#como">Cómo funciona</a>
          <a href="#planes">Planes</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <div className="row">
          {user ? (
            <Link className="btn btn-ink btn-sm" href="/panel">Ir a mi panel</Link>
          ) : (
            <>
              <Link className="btn btn-ghost btn-sm" href="/ingresar">Ingresar</Link>
              <Link className="btn btn-ink btn-sm" href="/registro">Crear cuenta</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="wrap lp-hero">
          <div className="lp-hero-t">
            <p className="eyebrow">Link en bio para vender</p>
            <h1 className="home-h1">Tu negocio en <span className="u">un link.</span></h1>
            <p className="lede">Enlaces, catálogo y pedidos por WhatsApp en una sola página, hecha para tu bio de Instagram y TikTok. Y estadísticas que te muestran qué publicación trajo cada venta.</p>
            <div className="row" style={{ marginTop: 28 }}>
              <Link className="btn btn-primary btn-lg" href={user ? '/panel' : '/registro'}>{user ? 'Ir a mi panel' : 'Crear mi página'}</Link>
              <a className="btn btn-lg" href="#ejemplo">Ver cómo se ve</a>
            </div>
            <ul className="lp-ticks">
              <li><Icon name="check" />Gratis para empezar</li>
              <li><Icon name="check" />14 días de Pro de regalo</li>
              <li><Icon name="check" />Lista en un minuto</li>
            </ul>
          </div>
          <div className="lp-hero-v" id="ejemplo">
            <HomeDemo />
          </div>
        </section>

        <section className="wrap lp-sec" id="como">
          <h2 className="lp-h2">Cómo funciona</h2>
          <ol className="lp-steps">
            {STEPS.map((s) => (
              <li key={s.n} className="lp-step">
                <span className="lp-n">{s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.d}{s.n === '1' ? <b className="mono">{host}/tumarca</b> : null}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap lp-sec" id="funciones">
          <h2 className="lp-h2">Todo lo que necesitás para vender desde tu bio</h2>
          <div className="lp-feats">
            {FEATURES.map((f) => (
              <article key={f.t} className="lp-feat">
                <span className="lp-ico"><Icon name={f.icon} /></span>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </article>
            ))}
          </div>
          <p className="lp-soon"><span className="pill t-info">Pronto</span> Cobro online con Mercado Pago para tus propios clientes.</p>
        </section>

        <section className="wrap lp-sec" id="planes">
          <h2 className="lp-h2">Planes</h2>
          <p className="lp-sub">Todas las cuentas nuevas arrancan con 14 días de Pro. Después seguís gratis en el plan Inicial.</p>
          <div className="lp-plans">
            {PLANS.map((p) => (
              <article key={p.name} className={`lp-plan ${p.hot ? 'is-hot' : ''}`}>
                <header>
                  <h3>{p.name}</h3>
                  <span className="muted">{p.tag}</span>
                </header>
                <p className="lp-price">{p.price}<small className="lp-per">{p.per}</small></p>
                <ul>
                  {p.items.map((it) => <li key={it}><Icon name="check" />{it}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="wrap lp-sec lp-faq" id="preguntas">
          <h2 className="lp-h2">Preguntas frecuentes</h2>
          <div className="lp-faq-l">
            {FAQ.map((f) => (
              <details key={f.q} className="lp-q">
                <summary>{f.q}<Icon name="down" className="i" /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="wrap lp-sec">
          <div className="lp-cta">
            <h2>Armá tu página hoy</h2>
            <p>Es gratis, no necesitás saber de diseño y en un minuto tenés tu link para compartir.</p>
            <Link className="btn btn-primary btn-lg" href={user ? '/panel' : '/registro'}>{user ? 'Ir a mi panel' : 'Crear mi página'}</Link>
          </div>
        </section>
      </main>

      <footer className="wrap lp-foot">
        <Wordmark />
        <span className="muted">© {new Date().getFullYear()} Publi-City · Hecho en Argentina</span>
        <nav className="row" aria-label="Enlaces del pie">
          <Link href="/ingresar">Ingresar</Link>
          <Link href="/registro">Crear cuenta</Link>
          <Link href="/terminos">Términos</Link>
          <Link href="/privacidad">Privacidad</Link>
        </nav>
      </footer>
    </div>
  )
}
