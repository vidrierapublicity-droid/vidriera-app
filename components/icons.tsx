// Íconos de trazo propios (los mismos del prototipo). Sin logos de marcas.
const PATHS: Record<string, string> = {
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  chat: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12Z"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="13" r="3.5"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  play: '<circle cx="12" cy="12" r="8.5"/><path d="m10.3 8.8 5 3.2-5 3.2V8.8Z"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z"/>',
  store: '<path d="M4 9.5V20h16V9.5"/><path d="M3 5h18l-1 4.5a2.8 2.8 0 0 1-5.3.5 2.8 2.8 0 0 1-5.4 0A2.8 2.8 0 0 1 4 9.5L3 5Z"/><path d="M10 20v-5h4v5"/>',
  chart: '<path d="M4 4v16h16"/><path d="m7.5 14 3.5-4 3 3 5-6"/>',
  shield: '<path d="M12 3.5 5 6.5v5.2c0 4.3 3 7.6 7 8.8 4-1.2 7-4.5 7-8.8V6.5l-7-3Z"/>',
  key: '<circle cx="8" cy="15" r="3.5"/><path d="m10.5 12.5 8-8M16 7l2.5 2.5M13.5 9.5 15 11"/>',
  logout: '<path d="M14 4.5h4.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H14M9 16l-4-4 4-4M5 12h10"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9L17.5 7M10 11v5M14 11v5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 5.6A9.700 9.700 0 0 1 12 5.5c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3.200 3.900M6.500 7.400A15.700 15.700 0 0 0 2.500 12S6 18.500 12 18.500c1.600 0 3-.4 4.200-1M9.900 9.900a2.800 2.800 0 0 0 4.200 3.700"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.500 3.500 3 3-2.500L20 16"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  type: '<path d="M5 6.500V5h14v1.500M12 5v14M9 19h6"/>',
  palette: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.400 0 2-.9 2-1.800 0-1.200-1-1.400-1-2.500 0-.9.700-1.700 1.700-1.700H17a3.500 3.500 0 0 0 3.500-3.500C20.500 6.700 16.700 3.500 12 3.500Z"/><circle cx="7.800" cy="11" r="1"/><circle cx="10.500" cy="7.500" r="1"/><circle cx="15" cy="8" r="1"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  upload: '<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19h14"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.500a2 2 0 0 0 2 2h2.500"/>',
  pencil: '<path d="m4 20 1-4L16.500 4.500a2 2 0 0 1 3 3L8 19l-4 1Z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.200 10.800 7.600-3.600M8.200 13.200l7.600 3.600"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500H14zM19.500 14v.010M17.500 19.500h2.500V17.500M14 20v.010"/>',
  download: '<path d="M12 4.500v11M7.500 11 12 15.500 16.500 11M5 19.500h14"/>',
  star: '<path d="m12 4 2.400 5 5.400.700-4 3.800 1 5.400-4.800-2.600-4.800 2.600 1-5.400-4-3.800 5.400-.700L12 4Z"/>',
  heart: '<path d="M12 19.500S4.500 15 4.500 9.500A4 4 0 0 1 12 7.800a4 4 0 0 1 7.500 1.700c0 5.500-7.500 10-7.500 10Z"/>',
  calendar: '<rect x="4" y="5.500" width="16" height="14" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
  send: '<path d="M20.500 4 3.500 11l6.500 2.500L12.500 20l8-16Z"/><path d="m10 13.500 5-5"/>',
  briefcase: '<rect x="3.500" y="8" width="17" height="11.500" rx="2.500"/><path d="M9 8V6.500A1.500 1.500 0 0 1 10.500 5h3A1.500 1.500 0 0 1 15 6.500V8M3.500 13h17"/>',
  video: '<rect x="3.500" y="6.500" width="12" height="11" rx="2.500"/><path d="m15.500 11 5-3v8l-5-3"/>',
  hash: '<path d="M9 4 7.500 20M16.500 4 15 20M4.500 9h16M3.500 15h16"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M3 10h18V7H3zM12 7v13M12 7C10.500 3.500 7 4 7.500 6S12 7 12 7Zm0 0c1.500-3.500 5-3 4.500-1S12 7 12 7Z"/>',
}

/** Íconos que se pueden poner en un link (nombre de ícono, etiqueta). */
export const LINK_ICONS: [string, string][] = [
  ['link', 'Link'], ['globe', 'Web'], ['store', 'Tienda'], ['bag', 'Bolsa'], ['card', 'Pago'], ['chat', 'Chat'], ['mail', 'Email'],
  ['camera', 'Foto'], ['music', 'Música'], ['play', 'Video'], ['pin', 'Lugar'], ['calendar', 'Turnos'], ['star', 'Estrella'],
  ['heart', 'Corazón'], ['gift', 'Regalo'], ['download', 'Descarga'], ['briefcase', 'Trabajo'], ['users', 'Gente'],
]

export const SOCIAL_ICON: Record<string, string> = {
  instagram: 'camera', tiktok: 'music', whatsapp: 'chat', youtube: 'play', facebook: 'users', web: 'globe', email: 'mail',
  x: 'hash', threads: 'hash', linkedin: 'briefcase', telegram: 'send', spotify: 'music', twitch: 'video', pinterest: 'pin',
  github: 'link', behance: 'palette', soundcloud: 'music', discord: 'chat', snapchat: 'camera', mercadolibre: 'store',
}

export function Icon({ name, className = 'i' }: { name: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: PATHS[name] ?? '' }}
    />
  )
}
