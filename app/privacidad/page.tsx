import type { Metadata } from 'next'
import { LegalShell, titularLine } from '@/components/legal-shell'
import { LEGAL, type LegalSection } from '@/lib/legal'

export const metadata: Metadata = { title: 'Política de privacidad' }

// BORRADOR: describe lo que Publi-City hace hoy con los datos. Conviene que lo revise un abogado
// antes de abrir el servicio al público y que se actualice si cambian los proveedores o las funciones.
export default function Privacidad() {
  const sections: LegalSection[] = [
    {
      h: 'Quién es responsable de tus datos',
      p: [
        `Publi-City es responsable del tratamiento de los datos de las personas que crean una cuenta.${titularLine()} Contacto: ${LEGAL.email}.`,
        'Los datos que las visitas dejan en los formularios de una página (por ejemplo su nombre, email o WhatsApp) los recibe la persona dueña de esa página, que decide qué hacer con ellos. Publi-City solo los guarda para entregárselos.',
      ],
    },
    {
      h: 'Qué datos guardamos',
      p: [
        'De tu cuenta: tu email, tu nombre, tu contraseña (guardada cifrada: nadie puede verla, tampoco nosotros) y el plan que tenés.',
        'De tu página: lo que cargues en el editor, como textos, fotos, links, productos, precios y tu número de WhatsApp.',
        'De quienes visitan una página: estadísticas anónimas de uso, como cuántas visitas y clics hubo, desde qué sitio llegaron (por ejemplo Instagram o Google), qué tipo de dispositivo usan y su ubicación aproximada (país, provincia y ciudad). No guardamos la dirección IP: se usa en el momento para estimar la ubicación y para limitar abusos, y después se descarta. Para contar visitantes únicos generamos un código que no permite identificar a la persona y que cambia todos los días.',
        'De quienes completan un formulario: lo que escriban en él (nombre, email, WhatsApp, mensaje), que queda disponible para el dueño de la página.',
      ],
    },
    {
      h: 'Cookies',
      p: [
        'Publi-City usa únicamente las cookies necesarias para mantener tu sesión iniciada. No usamos cookies de publicidad ni de seguimiento entre sitios.',
        'Las personas con plan Pro o Negocio pueden activar en su propia página píxeles de Meta, Google Analytics o TikTok. En ese caso, esos servicios pueden usar cookies y recibir datos de quienes visitan esa página, según sus propias políticas. La decisión de activarlos y la responsabilidad de informarlo a sus visitas es de la persona dueña de la página; Publi-City no recibe esa información.',
      ],
    },
    {
      h: 'Para qué usamos los datos',
      p: [
        'Para crear y mantener tu cuenta, mostrar tu página, mostrarte tus estadísticas y contactos, enviarte los emails del servicio (confirmación de cuenta, cambio de contraseña, avisos importantes), dar soporte, prevenir abusos y cumplir obligaciones legales.',
        'No vendemos tus datos ni los de tus visitas, ni los usamos para publicidad de terceros.',
      ],
    },
    {
      h: 'Con quién los compartimos',
      p: [
        'Usamos proveedores que procesan datos por cuenta nuestra: Supabase (base de datos y autenticación, con servidores en São Paulo, Brasil), Vercel (alojamiento del sitio), Resend (envío de emails) y Mercado Pago (cobro de los planes pagos: Mercado Pago recibe los datos de pago directamente y a nosotros nos informa si el pago se acreditó y por qué monto; no vemos los datos de tu tarjeta). Esto puede implicar que los datos se traten fuera de la Argentina; exigimos a los proveedores medidas de seguridad adecuadas.',
        'Solo entregamos datos a una autoridad cuando una norma o una orden judicial lo exige.',
      ],
    },
    {
      h: 'Cuánto tiempo los conservamos',
      p: [
        'Los datos de tu cuenta y de tu página, mientras tengas la cuenta. Las estadísticas de visitas, hasta 400 días. Los contactos recibidos por formularios, hasta que los borres o se elimine la cuenta.',
        'Si pedís la baja, eliminamos tu cuenta y tus datos, salvo lo que debamos conservar por una obligación legal.',
      ],
    },
    {
      h: 'Tus derechos',
      p: [
        `Podés pedir acceso, rectificación, actualización o supresión de tus datos escribiendo a ${LEGAL.email} desde el email de tu cuenta. Respondemos dentro de los plazos que fija la ley. El acceso es gratuito a intervalos no inferiores a seis meses, salvo que acredites un interés legítimo.`,
        'La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley N.º 25.326, tiene la atribución de atender las denuncias y reclamos de quienes resulten afectados en sus derechos por el incumplimiento de las normas de protección de datos personales.',
      ],
    },
    {
      h: 'Seguridad',
      p: ['Protegemos los datos con conexiones cifradas, contraseñas guardadas con cifrado y reglas de acceso para que cada cuenta vea solamente lo suyo. Ningún sistema es infalible: si ocurre un incidente que te afecte, te lo vamos a comunicar.'],
    },
    {
      h: 'Menores de edad',
      p: ['Publi-City no está dirigida a menores de 18 años y no creamos cuentas a sabiendas para ellos.'],
    },
    {
      h: 'Cambios en esta política',
      p: ['Si cambiamos algo importante (por ejemplo un proveedor o el uso de los datos), actualizamos esta página y te avisamos por email o dentro del servicio.'],
    },
  ]
  return (
    <LegalShell
      title="Política de privacidad"
      intro="Qué datos guardamos, para qué los usamos y cómo podés pedir que los corrijamos o los borremos. Escrito en simple, sin letra chica."
      sections={sections}
    />
  )
}
