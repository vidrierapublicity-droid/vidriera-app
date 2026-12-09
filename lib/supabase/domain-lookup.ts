// Busca a qué página pertenece un dominio propio. Corre en el proxy, así que usa
// la clave pública y la función abierta page_by_domain, con una memoria corta.
const cache = new Map<string, { slug: string | null; until: number }>()

export async function slugForDomain(host: string): Promise<string | null> {
  const now = Date.now()
  const hit = cache.get(host)
  if (hit && hit.until > now) return hit.slug
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/page_by_domain`, {
      method: 'POST',
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ p_domain: host }),
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    })
    if (!res.ok) return null // ante una falla no guardamos nada: se reintenta en el próximo pedido
    const value = (await res.json()) as unknown
    const slug = typeof value === 'string' && /^[a-z0-9._]{3,30}$/.test(value) ? value : null
    cache.set(host, { slug, until: now + (slug ? 60_000 : 15_000) })
    if (cache.size > 2000) for (const [k, v] of cache) if (v.until < now) cache.delete(k)
    return slug
  } catch {
    return null
  }
}

/** Para que un cambio (dominio nuevo o quitado) se note enseguida en esta instancia. */
export function forgetDomain(host: string) {
  cache.delete(host)
}
