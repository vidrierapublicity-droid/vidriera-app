'use client'
import { useState } from 'react'
import { PublicPage } from '@/components/public-page'
import { THEMES } from '@/lib/themes'
import type { PublicPageData } from '@/lib/types'

const THEME_CHOICES = ['vidrio', 'noche', 'esmalte', 'cartel'] as const

// Una página de muestra, siempre disponible (no depende de la base de datos).
const DEMO: Omit<PublicPageData, 'page'> & { page: Omit<PublicPageData['page'], 'design'> } = {
  page: {
    id: 'demo', slug: 'mika', name: 'Mika Cerámica', bio: 'Tazas y macetas hechas a mano en Rosario. Envíos a todo el país.',
    location: 'Rosario, Santa Fe', avatar_path: null, settings: { whatsapp: '5491100000000', cuotas: 3, hideBrand: false }, plan: 'pro',
  },
  blocks: [
    { id: 'b1', type: 'social', data: { items: [{ net: 'instagram', handle: 'tu.marca' }, { net: 'tiktok', handle: 'tumarca' }, { net: 'whatsapp', handle: '' }] } },
    { id: 'b2', type: 'link', data: { title: 'Pedí a medida', url: 'https://example.com', featured: true } },
    { id: 'b3', type: 'products', data: { title: 'Lo más pedido', layout: 'grid' } },
  ],
  products: [
    { id: 'p1', block_id: 'b3', name: 'Taza esmaltada', description: 'Hecha a mano, 300 ml.', price: 9800, compare_at_price: 11500, stock: 4, image_path: null, illustration: { kind: 'mug', color: '#E8795A' } },
    { id: 'p2', block_id: 'b3', name: 'Maceta chica', description: '', price: 7400, compare_at_price: null, stock: null, image_path: null, illustration: { kind: 'planter', color: '#7BA48F' } },
    { id: 'p3', block_id: 'b3', name: 'Bowl de cerámica', description: '', price: 12600, compare_at_price: null, stock: null, image_path: null, illustration: { kind: 'bowl', color: '#E2B35B' } },
    { id: 'p4', block_id: 'b3', name: 'Plato playo', description: '', price: 8900, compare_at_price: null, stock: null, image_path: null, illustration: { kind: 'plate', color: '#6F8FD9' } },
  ],
  integrations: { mercadopago: false, stripe: false, transfer: false, whatsapp_orders: true, meta_pixel_id: null, ga4_id: null },
}

/** Celular con una vidriera de ejemplo; los botones de abajo cambian el diseño para mostrar la idea. */
export function HomeDemo() {
  const [theme, setTheme] = useState<string>('vidrio')
  const data: PublicPageData = { ...DEMO, page: { ...DEMO.page, design: { theme } } }
  return (
    <div className="lp-demo">
      <div className="lp-phone" aria-label="Ejemplo de una vidriera">
        <div className="lp-phone-in">
          <div inert>
            <PublicPage data={data} preview />
          </div>
        </div>
      </div>
      <div className="lp-themes" role="group" aria-label="Probá un diseño">
        <span className="lp-themes-l">Probá un diseño</span>
        {THEME_CHOICES.map((key) => (
          <button key={key} type="button" className="lp-theme" aria-pressed={theme === key} onClick={() => setTheme(key)}>
            <i style={{ background: THEMES[key].bg, borderColor: THEMES[key].accent }} aria-hidden="true" />
            {THEMES[key].label}
          </button>
        ))}
      </div>
    </div>
  )
}
