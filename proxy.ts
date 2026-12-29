import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'
import { slugForDomain } from '@/lib/supabase/domain-lookup'
import { hostOf, isOwnHost, isPassThrough } from '@/lib/domains'

// Next.js 16: este archivo reemplaza a middleware.ts
const SESSION_PATHS = ['/panel', '/admin', '/cuenta', '/ingresar', '/registro', '/api/editor']
const needsSession = (path: string) => path === '/' || SESSION_PATHS.some((base) => path === base || path.startsWith(base + '/'))

export async function proxy(request: NextRequest) {
  const host = hostOf(request.headers.get('host'))
  const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')

  // Dominio de Publi-City: solo las rutas con sesión pasan por Supabase; las páginas públicas siguen directo.
  if (isOwnHost(host, site.hostname)) {
    return needsSession(request.nextUrl.pathname) ? updateSession(request) : NextResponse.next()
  }

  // Dominio propio de alguien: se muestra su página en la raíz.
  const path = request.nextUrl.pathname
  if (isPassThrough(path)) return NextResponse.next()

  const slug = await slugForDomain(host)
  if (!slug) {
    return new NextResponse('Este dominio todavía no está conectado a ninguna página.', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    })
  }
  if (path === '/') {
    const url = request.nextUrl.clone()
    url.pathname = `/${slug}`
    return NextResponse.rewrite(url)
  }
  // Cualquier otra ruta (el panel, /terminos…) vive en el sitio de Publi-City.
  const to = new URL(path === `/${slug}` ? '/' : path + request.nextUrl.search, path === `/${slug}` ? request.url : site)
  return NextResponse.redirect(to, 307)
}

export const config = {
  // Todo menos los archivos estáticos de Next (así los dominios propios pueden mostrar la página en "/").
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)'],
}
