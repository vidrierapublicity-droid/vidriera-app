import type { Metadata } from 'next'
import { LegalShell, titularLine } from '@/components/legal-shell'
import { LEGAL, type LegalSection } from '@/lib/legal'
import { publicHost } from '@/lib/site'
import { PLAN_PRICE } from '@/lib/billing'
import { money } from '@/lib/format'

export const metadata: Metadata = { title: 'Términos y condiciones' }

// BORRADOR: es un texto de partida escrito para el funcionamiento actual de Publi-City.
// Conviene que lo revise un abogado antes de abrir el servicio al público.
export default function Terminos() {
  const host = publicHost()
  const sections: LegalSection[] = [
    {
      h: 'Qué es Publi-City',
      p: [
        `Publi-City (${host}) es un servicio que te permite crear una página pública con tus enlaces, tus redes, tu catálogo de productos y formularios de contacto, y compartirla con un link propio. Los pedidos se coordinan por WhatsApp entre vos y tus clientes.${titularLine()}`,
        'Al crear una cuenta o usar el servicio aceptás estos términos y la Política de privacidad.',
      ],
    },
    {
      h: 'Tu cuenta',
      p: [
        'Tenés que ser mayor de 18 años y tener capacidad legal para contratar. Los datos que cargues al registrarte tienen que ser verdaderos y mantenerse actualizados.',
        'Sos responsable de tu contraseña y de todo lo que se haga desde tu cuenta. Si sospechás que alguien entró sin tu permiso, cambiá la contraseña y avisanos.',
      ],
    },
    {
      h: 'Tu contenido y tu responsabilidad',
      p: [
        'Todo lo que publicás en tu página (textos, fotos, nombres, precios, descripciones, enlaces) es tuyo y de tu responsabilidad. Declarás que tenés derecho a usarlo y que no infringe derechos de terceros, como marcas, derechos de autor o imagen de otras personas.',
        'Nos das permiso para almacenar, mostrar y distribuir ese contenido, únicamente para prestarte el servicio: mostrar tu página a quienes la visiten y mantener copias de seguridad.',
      ],
    },
    {
      h: 'Uso aceptable',
      p: [
        'No podés usar Publi-City para publicar contenido ilegal, engañoso o que infrinja derechos de terceros; ofrecer productos o servicios cuya venta esté prohibida; hacerte pasar por otra persona o marca; enviar spam; ni intentar vulnerar la seguridad del servicio o acceder a datos de otras cuentas.',
        'Podemos retirar contenido o suspender páginas y cuentas que incumplan estas reglas o que nos lleguen denunciadas por una autoridad o por un tercero con fundamento. Cuando sea posible, te avisamos primero.',
      ],
    },
    {
      h: 'Las ventas son entre vos y tus clientes',
      p: [
        'Publi-City es una herramienta para mostrar tu oferta y recibir consultas y pedidos. No participamos de la compraventa: no vendemos tus productos, no cobramos por tu cuenta ni garantizamos entregas, calidad, precios o pagos.',
        'Vos sos el único responsable frente a quien te compra: precios, stock, plazos, entrega, garantías, facturación, impuestos y el cumplimiento de las normas que te correspondan como vendedor, incluida la de defensa del consumidor.',
      ],
    },
    {
      h: 'Planes y prueba gratis',
      p: [
        'Las cuentas nuevas empiezan con 14 días del plan Pro. Al terminar la prueba, la cuenta pasa al plan Inicial, que es gratuito y tiene límites (hoy: 1 página, hasta 5 productos y estadísticas del último mes).',
        `Los planes pagos son Pro (${money(PLAN_PRICE.pro)} por mes) y Negocio (${money(PLAN_PRICE.negocio)} por mes), en pesos argentinos. Se pagan por adelantado, por la cantidad de meses que elijas (1, 3, 6 o 12), con Mercado Pago o por transferencia bancaria. No hay débito automático ni permanencia mínima: si no renovás, no se te cobra nada más.`,
        'Los pagos con Mercado Pago los procesa Mercado Pago bajo sus propios términos: Publi-City no ve ni guarda los datos de tu tarjeta. Cuando se acredita el pago (en el momento, o cuando lo confirmamos si pagaste por transferencia), el plan se activa y queda pago hasta la fecha que ves en «Mi plan». Si renovás antes del vencimiento, los meses se suman al final del período vigente. Si el plan vence y no lo renovás, tenés 3 días de gracia; después la cuenta pasa al plan Inicial. No borramos tus datos, pero tu cuenta queda sujeta a los límites del plan Inicial hasta que vuelvas a un plan pago.',
        'Los pagos de períodos ya transcurridos no se reintegran. Si pagaste y no pudimos darte el servicio, escribinos y lo resolvemos. Podemos modificar los planes, sus límites y sus precios; los cambios no se aplican a períodos ya pagados y te los avisamos con anticipación razonable.',
      ],
    },
    {
      h: 'Suspensión y baja',
      p: [
        `Podés dejar de usar Publi-City cuando quieras. Para eliminar tu cuenta y tus datos escribinos a ${LEGAL.email} desde el email con el que te registraste.`,
        'Podemos suspender o cerrar una cuenta que incumpla estos términos, que ponga en riesgo el servicio o a otras personas, o que lleve mucho tiempo sin uso.',
      ],
    },
    {
      h: 'Disponibilidad y límites de responsabilidad',
      p: [
        'Trabajamos para que el servicio funcione de forma continua, pero se ofrece “tal cual es”: puede haber interrupciones, errores o cambios. No garantizamos que esté libre de fallas ni que cumpla un nivel de ventas o de visitas determinado.',
        'En la máxima medida que permita la ley, no respondemos por lucro cesante, pérdida de ventas, de clientes o de datos, ni por daños indirectos derivados del uso o de la imposibilidad de uso del servicio. Esto no limita los derechos que la ley te reconozca como consumidor.',
      ],
    },
    {
      h: 'Propiedad intelectual de Publi-City',
      p: ['El software, el diseño, la marca “Publi-City” y sus logotipos son de Publi-City. Estos términos no te transfieren ningún derecho sobre ellos, más allá de usar el servicio como está previsto.'],
    },
    {
      h: 'Cambios en estos términos',
      p: ['Podemos actualizar estos términos. Si el cambio es importante te lo avisamos por email o dentro del servicio. Si seguís usando Publi-City después de la fecha de actualización, entendemos que los aceptás.'],
    },
    {
      h: 'Ley aplicable',
      p: ['Estos términos se rigen por las leyes de la República Argentina. Cualquier conflicto se resuelve ante los tribunales competentes de la República Argentina, sin perjuicio de los derechos que la ley otorga a los consumidores.'],
    },
  ]
  return (
    <LegalShell
      title="Términos y condiciones"
      intro="Leelos con calma: explican cómo funciona Publi-City, qué esperamos de vos y qué podés esperar de nosotros."
      sections={sections}
    />
  )
}
