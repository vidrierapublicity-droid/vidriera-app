import 'server-only'

// Cliente mínimo de la API de Vercel para dominios. Necesita en el servidor:
//   VERCEL_API_TOKEN  (Vercel → Settings → Tokens)
//   VERCEL_PROJECT_ID (Project → Settings → General)
//   VERCEL_TEAM_ID    (solo si el proyecto está en un equipo)

const API = 'https://api.vercel.com'

export const vercelConfigured = () => Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID)

export type DomainState = {
  /** El dominio ya apunta a Vercel y está verificado para este proyecto. */
  active: boolean
  /** Desafío de verificación TXT, si Vercel lo pide (el dominio está en otra cuenta). */
  verification: { type: string; domain: string; value: string }[]
  cname: string
  ipv4: string
  message: string | null
}

type Json = Record<string, unknown>

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: Json }> {
  const url = new URL(path, API)
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set('teamId', process.env.VERCEL_TEAM_ID)
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${process.env.VERCEL_API_TOKEN}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store',
  })
  const json = (await res.json().catch(() => ({}))) as Json
  return { status: res.status, json }
}

const project = () => encodeURIComponent(process.env.VERCEL_PROJECT_ID ?? '')

function errorCode(json: Json): string {
  const e = json.error as Json | undefined
  return String(e?.code ?? '')
}

/** Suma el dominio al proyecto. Es idempotente: si ya estaba, sigue. */
export async function addDomain(domain: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { status, json } = await call('POST', `/v10/projects/${project()}/domains`, { name: domain })
  if (status === 200 || status === 201) return { ok: true }
  const code = errorCode(json)
  if (code === 'domain_already_in_use' || status === 409) {
    // Si ya está en ESTE proyecto, no hay problema; si está en otro, no se puede usar.
    const own = await call('GET', `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}`)
    if (own.status === 200) return { ok: true }
    return { ok: false, error: 'Ese dominio ya está conectado en otro lado. Si es tuyo, quitalo de ahí primero.' }
  }
  if (code === 'forbidden' || status === 401 || status === 403) return { ok: false, error: 'No pudimos autorizarnos con Vercel. Avisá al soporte.' }
  console.error('Vercel addDomain', status, json)
  return { ok: false, error: 'No pudimos agregar el dominio. Probá de nuevo en un rato.' }
}

/** Mira cómo está el dominio: verificado en el proyecto y con el DNS bien apuntado. */
export async function checkDomain(domain: string): Promise<DomainState> {
  // Si Vercel todavía lo ve sin verificar, le pedimos que revise de nuevo el desafío.
  const first = await call('GET', `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}`)
  if (first.status === 200 && first.json.verified === false) {
    await call('POST', `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}/verify`)
  }
  const [proj, conf] = await Promise.all([
    call('GET', `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}`),
    call('GET', `/v6/domains/${encodeURIComponent(domain)}/config?projectIdOrName=${project()}`),
  ])
  const verified = proj.status === 200 && proj.json.verified === true
  let verification = (Array.isArray(proj.json.verification) ? proj.json.verification : [])
    .map((v) => v as Json)
    .map((v) => ({ type: String(v.type ?? ''), domain: String(v.domain ?? ''), value: String(v.value ?? '') }))
    .filter((v) => v.type && v.domain && v.value)

  // Si el desafío ya está resuelto, Vercel marca verified: true y no hace falta mostrarlo.
  if (verified) verification = []
  const misconfigured = conf.status === 200 ? conf.json.misconfigured !== false : true
  const cname = String((((conf.json.recommendedCNAME as Json[] | undefined) ?? [])[0] ?? {}).value ?? '') || 'cname.vercel-dns.com'
  const ipv4Raw = ((conf.json.recommendedIPv4 as Json[] | undefined) ?? [])[0]?.value
  const ipv4 = (Array.isArray(ipv4Raw) ? String(ipv4Raw[0] ?? '') : String(ipv4Raw ?? '')) || '76.76.21.21'

  const active = verified && !misconfigured
  let message: string | null = null
  if (!active) {
    if (proj.status === 404) message = 'Todavía no está agregado. Probá de nuevo.'
    else if (verification.length) message = 'Falta un registro TXT para confirmar que el dominio es tuyo.'
    else if (misconfigured) message = 'Todavía no vemos el registro DNS. Puede tardar un rato en propagarse.'
  }
  return { active, verification, cname, ipv4, message }
}

export async function removeDomain(domain: string): Promise<void> {
  const { status, json } = await call('DELETE', `/v9/projects/${project()}/domains/${encodeURIComponent(domain)}`)
  if (status !== 200 && status !== 404) console.error('Vercel removeDomain', status, json)
}
