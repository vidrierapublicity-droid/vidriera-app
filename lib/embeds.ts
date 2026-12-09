// Videos y música que se pueden mostrar dentro de la página.
// Solo YouTube, Spotify y Vimeo, y la dirección del reproductor se arma
// acá con identificadores validados: nunca se usa tal cual lo que pega la persona.

export type Embed = {
  provider: 'youtube' | 'spotify' | 'vimeo'
  label: string
  /** Dirección del reproductor (iframe). */
  src: string
  /** Altura fija en px; si es null se usa proporción 16:9. */
  height: number | null
}

const ID = /^[A-Za-z0-9_-]{6,64}$/
const SPOTIFY_KINDS = new Set(['track', 'album', 'playlist', 'episode', 'show', 'artist'])

function parse(raw: string): URL | null {
  let s = String(raw ?? '').trim()
  if (!s || s.length > 500) return null
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null
  } catch {
    return null
  }
}

export function parseEmbed(raw: string | null | undefined): Embed | null {
  const u = parse(raw ?? '')
  if (!u) return null
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  const parts = u.pathname.split('/').filter(Boolean)

  // YouTube: watch?v=, youtu.be/, shorts/, live/, embed/ y listas
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    let id = ''
    if (host === 'youtu.be') id = parts[0] ?? ''
    else if (parts[0] === 'watch') id = u.searchParams.get('v') ?? ''
    else if (['shorts', 'live', 'embed', 'v'].includes(parts[0] ?? '')) id = parts[1] ?? ''
    const list = u.searchParams.get('list') ?? ''
    if (ID.test(id)) {
      return { provider: 'youtube', label: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}`, height: null }
    }
    if (!id && ID.test(list) && (parts[0] === 'playlist' || parts[0] === 'watch' || parts[0] === 'embed')) {
      return { provider: 'youtube', label: 'YouTube', src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`, height: null }
    }
    return null
  }

  // Spotify: open.spotify.com/track/ID (acepta /intl-xx/ adelante)
  if (host === 'open.spotify.com') {
    const p = parts[0]?.startsWith('intl-') ? parts.slice(1) : parts
    const i = p[0] === 'embed' ? 1 : 0
    const kind = p[i] ?? ''
    const id = p[i + 1] ?? ''
    if (SPOTIFY_KINDS.has(kind) && /^[A-Za-z0-9]{10,40}$/.test(id)) {
      const compact = kind === 'track' || kind === 'episode'
      return { provider: 'spotify', label: 'Spotify', src: `https://open.spotify.com/embed/${kind}/${id}`, height: compact ? 152 : 352 }
    }
    return null
  }

  // Vimeo: vimeo.com/123456789
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = parts.find((x) => /^\d{5,12}$/.test(x)) ?? ''
    return id ? { provider: 'vimeo', label: 'Vimeo', src: `https://player.vimeo.com/video/${id}`, height: null } : null
  }

  return null
}
