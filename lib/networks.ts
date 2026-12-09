import { digits } from '@/lib/format'

const clean = (h: string) => h.trim().replace(/^@/, '')
const isUrl = (h: string) => /^https?:\/\//i.test(h.trim())
/** "usuario" -> "usuario"; "company/mi empresa" -> "company/mi%20empresa". Si pegan un link completo, se respeta. */
const seg = (h: string) => clean(h).split('/').filter(Boolean).map(encodeURIComponent).join('/')
const on = (base: string, prefix = '') => (h: string) => (isUrl(h) ? h.trim() : `${base}/${prefix}${seg(h)}`)

export const NETWORKS: Record<string, { label: string; url: (handle: string) => string }> = {
  instagram: { label: 'Instagram', url: on('https://instagram.com') },
  tiktok: { label: 'TikTok', url: on('https://www.tiktok.com', '@') },
  whatsapp: { label: 'WhatsApp', url: (h) => (digits(h) ? `https://wa.me/${digits(h)}` : '') },
  youtube: { label: 'YouTube', url: on('https://youtube.com', '@') },
  facebook: { label: 'Facebook', url: on('https://facebook.com') },
  x: { label: 'X (Twitter)', url: on('https://x.com') },
  threads: { label: 'Threads', url: on('https://www.threads.com', '@') },
  linkedin: { label: 'LinkedIn', url: (h) => (isUrl(h) ? h.trim() : `https://www.linkedin.com/${clean(h).includes('/') ? '' : 'in/'}${seg(h)}`) },
  telegram: { label: 'Telegram', url: on('https://t.me') },
  spotify: { label: 'Spotify', url: on('https://open.spotify.com') },
  twitch: { label: 'Twitch', url: on('https://twitch.tv') },
  pinterest: { label: 'Pinterest', url: on('https://pinterest.com') },
  github: { label: 'GitHub', url: on('https://github.com') },
  behance: { label: 'Behance', url: on('https://behance.net') },
  soundcloud: { label: 'SoundCloud', url: on('https://soundcloud.com') },
  discord: { label: 'Discord', url: on('https://discord.gg') },
  snapchat: { label: 'Snapchat', url: on('https://snapchat.com', 'add/') },
  mercadolibre: { label: 'Mercado Libre', url: (h) => (isUrl(h) ? h.trim() : `https://${h.trim()}`) },
  web: { label: 'Sitio web', url: (h) => (isUrl(h) ? h.trim() : `https://${h.trim()}`) },
  email: { label: 'Email', url: (h) => `mailto:${h.trim()}` },
}

/** Solo deja pasar http(s) y mailto. Nunca javascript: ni otros esquemas. */
export function safeUrl(u: string | null | undefined): string {
  const s = String(u ?? '').trim()
  if (/^https?:\/\//i.test(s)) return s
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(s)) return s
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s)) return `https://${s}`
  return ''
}

export function whatsappLink(phone: string | null | undefined, text: string): string {
  const n = digits(phone)
  return n.length >= 8 ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''
}
