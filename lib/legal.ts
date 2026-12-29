// Datos que se repiten en las páginas legales. Cambialos acá y se actualizan en las dos.
export const LEGAL = {
  /** Email de contacto para consultas, bajas y pedidos sobre datos personales. */
  email: 'vidriera.publicity@gmail.com',
  /** Nombre completo (o razón social) y CUIT de quien opera Publi-City. Si lo completás, aparece en las dos páginas. */
  titular: '',
  cuit: '',
  /** Fecha de la última revisión de los textos. */
  actualizado: '29 de diciembre de 2026',
}

export type LegalSection = { h: string; p: string[] }
