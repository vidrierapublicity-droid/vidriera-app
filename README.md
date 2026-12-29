# Publi-City · backend, base de datos y panel de administración

App real (Next.js 16 + Supabase) detrás del prototipo navegable. Incluye:

- **Base de datos Postgres** con seguridad por filas (RLS) en todas las tablas: cuentas, páginas, bloques, productos, pedidos, contactos, analítica anónima y auditoría.
- **Registro, ingreso y recuperación de contraseña** con Supabase Auth.
- **Panel del usuario** (`/panel`): sus páginas, números de los últimos 30 días, contactos y pedidos recientes, datos de la cuenta.
- **Estadísticas completas** (`/panel/estadisticas/<id>`): visitas, visitantes, clics y pedidos por WhatsApp contra el período anterior, gráfico por día, origen de las visitas (con el QR), bloques y productos más tocados, mapa de horarios, dispositivos, ciudades y exportación a CSV.
- **Editor visual** (`/panel/editor/<id>`): bloques (links con ícono o miniatura, redes, productos, formulario, cobro, texto, video o música de YouTube, Spotify y Vimeo), fotos, temas, colores y fondo propio (color, degradé o foto), con vista previa en vivo y guardado automático.
- **QR y compartir:** cada página tiene un botón para compartir y un código QR descargable (el QR cuenta como origen «Código QR» en las estadísticas).
- **Panel de administración** (`/admin`): usuarios, páginas, planes, suspensiones, contraseñas y auditoría.
- **Página pública** (`/<link>`) rápida, renderizada en el servidor, con registro de visitas y formularios.
- **Pruebas de seguridad** de la base (`supabase/tests/seguridad.sql`, 127 comprobaciones).

---

## Cómo funcionan los usuarios y las contraseñas

**Las contraseñas nunca se guardan ni se muestran.** Supabase Auth guarda solo un *hash* (bcrypt) en su propio esquema `auth`, al que la app no accede. Ni vos ni nadie del equipo puede ver una contraseña ni escribir una por el usuario. Eso es a propósito: si alguien entrara a tu panel, igual no podría llevarse contraseñas.

| Situación | Qué pasa |
|---|---|
| Alguien se registra en `/registro` | Se crea el usuario, su perfil, una **cuenta** (plan Pro con 14 días de prueba) y su **página** a partir de una plantilla. La página queda en borrador hasta que confirma el email. |
| Confirma el email | La página se publica sola. |
| Se olvidó la contraseña | Pide un link en `/recuperar` → le llega un email → el link (sirve una vez, vence en 1 hora) la lleva a `/cuenta/nueva-clave`, donde tiene 30 minutos para elegir la nueva. |
| Quiere cambiarla estando adentro | En **Mi cuenta**, escribiendo primero la contraseña actual. |
| Perdió el celular | En **Mi cuenta** → “Cerrar sesión en todos los dispositivos”. |

La sesión viaja en cookies que maneja `@supabase/ssr`, con un token firmado: si alguien lo modifica, deja de valer. `proxy.ts` la refresca en cada pedido y el servidor verifica la firma (`getClaims`) antes de mostrar algo privado. Para el panel de administración se consulta además al servidor de Auth en cada pedido, así una sesión cerrada o una cuenta suspendida pierde el acceso al instante.

### Qué podés hacer vos desde `/admin` cuando alguien no puede entrar

En la ficha de cada usuario (**Usuarios → clic en la persona**), sección *Acceso y contraseña*:

1. **Mandar email para crear contraseña nueva.** Le llega el mismo link que si lo pidiera ella.
2. **Generar link de recuperación.** Si el email no le llega, generás el link y se lo mandás por otro canal (por ejemplo, WhatsApp). Ojo: quien abra ese link entra a la cuenta, así que mandáselo solo a la persona titular y no lo abras vos.
3. **Cerrar todas las sesiones.** La obliga a volver a ingresar en todos lados.
4. **Confirmar el email a mano**, si el email de confirmación nunca llegó.

Todo queda registrado en **Auditoría** con tu email, fecha y detalle. Los links generados no se guardan en ningún lado.

### Roles del equipo

| Acción | Soporte | Superadmin |
|---|:---:|:---:|
| Ver usuarios, páginas, números y auditoría | ✓ | ✓ |
| Mandar link de contraseña, generar link, cerrar sesiones, confirmar email | ✓ (salvo a gente del equipo) | ✓ |
| Suspender y reactivar cuentas | ✓ (salvo a gente del equipo) | ✓ |
| Cambiar plan y días de prueba | ✓ | ✓ |
| Moderar páginas (publicar, borrador, suspender) y cambiar su link | ✓ | ✓ |
| Cambiar el email de ingreso de alguien | | ✓ |
| Dar o quitar roles del equipo | | ✓ |
| Borrar usuarios (con sus cuentas y páginas) | | ✓ |

Si alguien sin rol entra a `/admin`, ve una página de “no existe”. Los permisos se validan en el servidor en cada acción, no solo en los botones.

**Suspender** a alguien bloquea su ingreso, cierra sus sesiones, oculta todas sus páginas y, si era del equipo, le quita el rol; el motivo queda en la cuenta y en la auditoría. **Reactivar** devuelve el ingreso y las páginas (el rol del equipo hay que volver a darlo a mano). Una página suspendida no se puede borrar ni recrear con el mismo link. Para frenar una sola página (por ejemplo, por un reclamo), usá *Moderar esta página*.

---

## Puesta en marcha

Necesitás Node.js 20.9 o más nuevo y una cuenta en [Supabase](https://supabase.com).

### 1. Crear el proyecto en Supabase

Creá dos proyectos: uno para desarrollo y otro para producción (así los datos de prueba nunca se mezclan con los reales). Al crear el de **producción**, elegí la región **South America (São Paulo)**: es la más cercana a usuarios en Argentina y no se puede cambiar después de creado. En cada uno, andá a **Project Settings → API Keys** y copiá la URL, la *publishable key* y la *secret key*.

### 2. Crear las tablas

Con la CLI de Supabase:

```bash
npx supabase login
npx supabase link --project-ref TU_PROYECTO
npx supabase db push
```

O a mano: abrí **SQL Editor** y ejecutá, en orden, `supabase/migrations/20260925000100_esquema.sql` y `supabase/migrations/20260925000200_archivos.sql`.

### 3. Configurar Auth

En **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` en el proyecto de desarrollo; tu dominio (por ejemplo `https://publi-city.com.ar`) en producción.
- **Redirect URLs:** agregá `http://localhost:3000/**` y `https://tu-dominio/**`.

En **Authentication → Emails → Templates**, reemplazá estas tres plantillas por las de `supabase/templates/` (usan `token_hash`, así los links funcionan aunque la persona los abra en otro dispositivo):

| Plantilla de Supabase | Archivo | Asunto sugerido |
|---|---|---|
| Confirm signup | `confirmar.html` | Confirmá tu cuenta de Publi-City |
| Reset password | `recuperar.html` | Creá una contraseña nueva |
| Change email address | `cambio-email.html` | Confirmá tu nuevo email |

**SMTP propio (obligatorio para producción).** Sin SMTP propio, Supabase solo manda emails a las direcciones del equipo del proyecto y con un límite muy bajo por hora. Configurá un proveedor (Resend, Postmark, Amazon SES, Brevo…) en **Authentication → Emails → SMTP Settings**.

Recomendado también: contraseña de mínimo 8 caracteres, protección contra contraseñas filtradas (si tu plan la incluye) y *Secure email change* activado.

### 4. Variables de entorno

```bash
cp .env.example .env.local
```

Completá los valores. `SUPABASE_SECRET_KEY` es la llave maestra: va solo en `.env.local` y en las variables de entorno del servidor, nunca en Git ni en código del navegador. `ANALYTICS_SALT` es un texto largo al azar (por ejemplo, la salida de `openssl rand -hex 32`).

### 5. Instalar y arrancar

```bash
npm install
npm run dev
```

Abrí `http://localhost:3000`, registrate y confirmá el email.

### 6. Hacerte administrador

```bash
npm run admin:crear -- tu@email.com
```

Tu email tiene que estar confirmado (así nadie puede registrarlo antes que vos y quedarse con el rol). Volvé a entrar y vas a ver **Administración** en el menú. Para sumar a alguien de soporte: `npm run admin:crear -- persona@email.com soporte` (y `quitar` para sacarle el rol).

### 7. Datos de ejemplo (solo en desarrollo)

```bash
npm run demo:cargar
```

Crea usuarios `@example.com` con páginas, 60 días de visitas, pedidos y contactos: Mika Cerámica (`/mika`, Pro), Lucas Entrena (Negocio), Sofi Ilustra (Inicial), una cuenta suspendida, una sin confirmar y un usuario de soporte. Al final muestra la contraseña de todos. Para borrarlos: `npm run demo:cargar -- --borrar`. El script solo toca usuarios que creó él (los marca en `app_metadata`, que nadie puede escribir desde afuera) y se niega a correr si `NEXT_PUBLIC_SITE_URL` no es localhost, salvo que agregues `--si-es-desarrollo`.

### 8. Tareas programadas: pruebas vencidas y limpieza de estadísticas

Tres funciones para programar con Cron de Supabase (**Integrations → Cron**) o por SQL:

- `expire_trials()` pasa a plan Inicial las cuentas con la prueba vencida. Una vez por día.
- `expire_paid_plans(p_dias_de_gracia)` pasa a Inicial las cuentas cuyo «pagado hasta» venció hace más de 3 días (el valor por defecto). No toca las cuentas con plan puesto a mano (sin fecha). Una vez por día.
- `purge_old_events(p_days)` borra de la tabla de eventos (visitas, clicks, etc.) lo más viejo que `p_days` (por defecto 800, nunca menos de 365: el panel compara hasta 1 año contra el año anterior). Sin esto la tabla crece para siempre y las estadísticas se van poniendo más lentas. Con una vez por semana alcanza.

```sql
select cron.schedule('vencer-pruebas', '10 6 * * *', $$select public.expire_trials()$$);
select cron.schedule('vencer-planes-pagos', '15 6 * * *', $$select public.expire_paid_plans(3)$$);
select cron.schedule('limpiar-eventos', '20 6 * * 0', $$select public.purge_old_events()$$);
```

### 9. Publicar en Vercel

1. Subí el proyecto a un repositorio de GitHub (el `.gitignore` ya excluye `.env.local`).
2. En Vercel: **Add New → Project**, elegí el repositorio y cargá las mismas variables de entorno, con los valores del proyecto de producción y `NEXT_PUBLIC_SITE_URL=https://tu-dominio`. El `vercel.json` del proyecto ya deja las funciones en **São Paulo** (`gru1`), la misma región que Supabase.
3. Conectá tu dominio y actualizá la **Site URL** de Supabase de producción.

### 10. Cómo queda cacheada la página pública

Cada página pública (`/<link>`) se sirve desde caché hasta por 5 minutos, para que las visitas no golpeen la base de datos una por una. Guardar en el editor, publicar/despublicar desde **Mi cuenta** o moderar una página desde `/admin` actualizan esa página al instante (no hay que esperar los 5 minutos); el límite de 5 minutos es solo el resguardo para el único caso que no pasa por esas pantallas: cuando alguien confirma su email y su página se publica sola por un disparador de la base.

---

## Seguridad

- **RLS en todas las tablas.** Cada persona ve y edita solo lo de sus cuentas; el staff puede leer para dar soporte. Los tokens de pagos (`payment_secrets`) no tienen ninguna política: ni siquiera un usuario logueado puede leerlos.
- **La clave secreta se usa solo en el servidor** (`lib/supabase/admin.ts` importa `server-only`), y siempre después de verificar el permiso de quien hace la acción.
- **Auditoría inalterable desde la app:** nadie puede editar ni borrar registros con la clave pública.
- **Analítica anónima:** no se guarda la IP. Cada visitante se identifica con un hash que cambia todos los días.
- **Formularios públicos** con campo trampa contra bots y límite de envíos por minuto.
- **Probá la base** contra una instancia local (`npx supabase start`):

  ```bash
  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run db:probar
  ```

  Las pruebas corren dentro de una transacción y no dejan datos.

Antes de abrir al público, conviene sumar: MFA obligatorio para el staff, captcha en el registro (Cloudflare Turnstile se integra con Supabase Auth), límite de envíos compartido entre servidores (por ejemplo, Upstash Redis; el actual es por instancia) y backups con recuperación a un punto en el tiempo.

### 11. El editor visual

Desde **Mis páginas → Editar página** se abre el editor. Tiene tres secciones: **Contenido** (perfil, bloques y productos, que se ordenan con las flechas, se ocultan con el ojito y se borran con el tacho), **Diseño** (tema, color de acento, forma, estilo y tipografía) y **Ajustes** (WhatsApp para recibir pedidos, cuotas, título y descripción para Google, y ocultar la marca en planes Pro y Negocio). A la derecha se ve la página como en un celular, y se actualiza mientras escribís.

- **Guardado:** es automático, unos 2 segundos después de dejar de escribir (también está el botón **Guardar**). Cada guardado actualiza la página pública al instante. Si algo falla, por ejemplo por el límite de productos del plan, el error aparece arriba y se vuelve a intentar con el próximo cambio.
- **Fotos:** se achican en el navegador antes de subirse (máximo 1000 px en productos, 512 px en el perfil) y quedan en el bucket `media`, en `pages/<id de la página>/`. Si cambiás o quitás una foto, el archivo viejo queda guardado en Storage (ocupa poco; se puede limpiar más adelante).
- **El link** (la dirección de la página) y **publicar/despublicar** se siguen cambiando desde **Mis páginas → Editar datos básicos**.
- **Páginas suspendidas:** el editor se abre en solo lectura.
- Los ajustes de envío y retiro que ya existen en la base todavía no tienen pantalla: se conservan tal cual al guardar y se van a mostrar con el checkout (etapa 2).
- Límite conocido: si en plan Inicial (5 productos) alguien borra un producto y agrega otro dentro de los mismos 2 segundos, la base puede rechazar ese guardado porque agrega antes de borrar; con borrar primero, esperar un instante y agregar después, funciona.

---

**Paquete 1 (QR, embeds, fondos, redes).** Para activar el bloque «Video o música» hay que ejecutar una vez en el SQL Editor de Supabase `supabase/migrations/20261204000100_bloque_embed.sql` (la tabla de bloques solo aceptaba los tipos anteriores). Lo demás no necesita cambios en la base.

- **QR:** `lib/qr.ts` es un generador propio (sin dependencias, nivel de corrección M, hasta ~200 caracteres). Está verificado con un lector real.
- **Embeds:** `lib/embeds.ts` solo acepta YouTube, Spotify y Vimeo y arma la dirección del reproductor con identificadores validados. Nunca se usa tal cual lo que pega la persona. En el editor se muestra un recuadro en lugar de cargar el reproductor.
- **Fondo propio:** se guarda en `design` (`bgKind`, `bgColor`, `bgColor2`, `bgAngle`, `bgImage`, `bgDim`, `bgText`). Con fondo propio los textos y las tarjetas cambian de tono según el brillo del fondo. **La foto de fondo es de los planes Pro y Negocio**: en Inicial la página muestra el fondo del tema.
- **Redes:** ahora hay 20 (X, Threads, LinkedIn, Telegram, Spotify, Twitch, Pinterest, GitHub, Behance, SoundCloud, Discord, Snapchat y Mercado Libre, además de las anteriores). Si alguien pega el link completo en vez del usuario, se respeta.

**Paquete 2 (estadísticas).** Ejecutá una vez en el SQL Editor de Supabase `supabase/migrations/20261209000100_estadisticas_v2.sql`. Reemplaza la función `page_stats` por una versión que además cuenta los toques en «Pedir por WhatsApp» (también por día y por bloque), los formularios por día, los visitantes del período anterior y el detalle por producto. Todo lo que ya devolvía queda igual. Si el código se publica antes que el SQL, la pantalla funciona igual y simplemente no muestra esos números nuevos.

- **Historial por plan:** el período se elige entre última semana, 1, 3 y 6 meses y 1 año, hasta lo que permita el plan (Inicial 1 mes, Pro 6 meses, Negocio 1 año, o sea 30, 180 y 365 días; el tope real lo pone la base en `plan_limits()`). Los períodos que el plan no alcanza se ven bloqueados con el nombre del plan que los habilita.
- **Gráficos:** son SVG propios, sin librerías. Colores validados para daltonismo y modo oscuro; cada gráfico tiene su valor visible, tooltip al pasar el mouse y, el de líneas, recorrido con las flechas y vista de tabla.
- **Visitantes:** el identificador anónimo cambia todos los días, así que una misma persona cuenta una vez por día.
- **CSV:** separado con `;` y con BOM, que es lo que abre bien Excel en español. Los textos que empiezan con `=`, `+`, `-` o `@` se escapan para que no se tomen como fórmulas.
- **Pruebas de la base:** `supabase/tests/seguridad.sql` ahora tiene 60 comprobaciones (4 nuevas para las estadísticas v2).

**Paquete 3 (píxeles y dominio propio).** Ejecutá una vez en el SQL Editor `supabase/migrations/20261211000100_dominio_propio.sql`: crea la tabla `custom_domains`, la función `page_by_domain` y agrega el dominio a `get_public_page`. Es idempotente.

- **Píxeles (planes Pro y Negocio):** en Ajustes de cada página, ID del píxel de Meta, de Google Analytics 4 y de TikTok. Se guardan en `settings` de la página (sin migración). Los ID se validan con expresiones estrictas antes de entrar en ningún script; se pueden pegar con el código completo y se limpian solos. Los scripts se cargan solo en la página pública publicada, no en la vista previa. Eventos que se envían: clic en link o red, ver producto, agregar al carrito, pedido por WhatsApp y formulario enviado. Si la página no tiene ID, usa el de `integrations` de la cuenta. La política de privacidad ya aclara que esos servicios los activa y responde la persona dueña de la página. Código: `lib/pixels.ts`.
- **Dominio propio (Pro: 1; Negocio: 1 por página):** en Mis páginas → «Dominio propio». El servidor agrega el dominio al proyecto de Vercel con su API, la persona crea el registro DNS que se le muestra y «Revisar ahora» lo activa cuando Vercel confirma que el dominio está verificado y bien apuntado. El `proxy.ts` mira el host: si no es el de Publi-City, busca la página con `page_by_domain` y muestra su página en `/`; las demás rutas redirigen al sitio de Publi-City. El dominio pendiente de una cuenta se puede pisar a las 24 horas, para que nadie «reserve» un dominio ajeno. Si la cuenta baja a Inicial, el dominio deja de mostrar la página. Código: `lib/domains.ts`, `lib/vercel-domains.ts`, `app/panel/dominio`.
  - **Variables de entorno nuevas (en Vercel):** `VERCEL_API_TOKEN` (Settings → Tokens de tu cuenta de Vercel), `VERCEL_PROJECT_ID` (proyecto → Settings → General) y, si el proyecto está en un equipo, `VERCEL_TEAM_ID`. Sin ellas, la pantalla avisa que la función no está activada.
  - **Vercel Pro:** agregar dominios de clientes por API y cobrar el servicio requiere un plan de Vercel que lo permita (el plan Hobby es no comercial).
- **Pruebas de la base:** `supabase/tests/seguridad.sql` ahora tiene 77 comprobaciones (17 nuevas del dominio propio).

**Ajustes posteriores (historial en meses y programar links).** Ejecutá una vez `supabase/migrations/20261228000100_historial_en_meses.sql`.

- **Historial de estadísticas en meses:** Inicial 1 mes (30 días), Pro 6 meses (180) y Negocio 1 año (365). El selector de la pantalla pasa a «Última semana, 1 mes, 3 meses, 6 meses, 1 año» y las tarjetas comparan «vs. el mes anterior». La migración cambia `plan_limits()` y deja `purge_old_events` en 800 días por defecto (mínimo 365) para que «1 año contra el año anterior» tenga datos.
- **Programar bloques:** cada bloque tiene «Programar» con «Mostrar desde» y «Dejar de mostrar», en hora de Argentina (o la zona de la página). Se guarda como fecha exacta y la base ya filtraba por esas fechas, así que no necesita migración. La página pública se actualiza con su caché (hasta 5 minutos). Código: `lib/schedule.ts`, `components/editor/schedule.tsx`.
- **Pruebas de la base:** `supabase/tests/seguridad.sql` ahora tiene 82 comprobaciones (5 nuevas del historial).

**Cobro por transferencia (manual).** Ejecutá una vez `supabase/migrations/20261228000200_cobro_manual.sql` y programá `expire_paid_plans` (paso 8).

- **Precios y datos de transferencia:** todo en `lib/billing.ts` (`PLAN_PRICE`: Pro $11.290 y Negocio $26.290 por mes; `TRANSFER`: titular, CUIT, banco, CBU/CVU y alias). **Completá `TRANSFER` antes de cobrar**: mientras esté vacío, «Mi plan» le dice a la persona que escriba a soporte.
- **Flujo:** la persona entra a *Mi plan*, elige plan y meses (1, 3, 6 o 12), ve el total y los datos, transfiere poniendo su código `PUB-XXXXXX` en el concepto y toca «Ya transferí». En *Admin → Pagos* aparece el aviso: «Confirmar pago» activa el plan y calcula «pagado hasta» (si renueva el mismo plan vigente, suma al final del período; si cambia de plan o estaba vencido, cuenta desde hoy). También se puede «Registrar pago» desde la ficha de un usuario (si te pagaron sin avisar).
- **Vencimiento:** 3 días de gracia, después baja a Inicial (no se borra nada). Un banner en el panel avisa cuando falta una semana o menos. Todavía no hay recordatorios por email.
- **Plan puesto a mano** (Admin → usuario → «Guardar plan») deja el plan sin vencimiento de pago: sirve para regalos o acuerdos, y el cron no lo baja.
- **Seguridad:** los pagos y avisos solo se escriben desde el servidor (clave secreta). Desde el navegador solo se pueden leer los de las propias cuentas; `register_payment` y `expire_paid_plans` solo las puede ejecutar el servidor. Cada pago queda en la auditoría.
- **Pruebas de la base:** `supabase/tests/seguridad.sql` ahora tiene 127 comprobaciones (21 del cobro por transferencia y 23 de Mercado Pago).

**Pago con Mercado Pago (activación automática).** Ejecutá una vez `supabase/migrations/20261228000300_mercado_pago.sql`.

- **Cómo funciona:** en *Mi plan*, «Pagar con Mercado Pago» crea una orden (el monto lo calcula el servidor con `lib/billing.ts`, nunca el navegador) y lleva a la persona al Checkout Pro de Mercado Pago. Cuando el pago se acredita, el plan se activa solo: lo dispara el webhook y también la vuelta del checkout (`/panel/plan?pago=ok`), y confirmar es idempotente (el mismo pago nunca suma dos veces). La transferencia sigue disponible como alternativa.
- **Seguridad:** el webhook (`/api/mercadopago/webhook`) verifica la firma `x-signature` (HMAC-SHA256 con tu firma secreta) y **nunca confía en el contenido del mensaje**: el estado y el monto del pago se consultan a la API de Mercado Pago con tu token. Si el monto es menor o la moneda no es ARS, o el pago ya se usó en otra orden, no se activa nada y queda en *Admin → Pagos → Mercado Pago: para revisar*. Las devoluciones y contracargos también quedan ahí (el plan no se baja solo).
- **Puesta en marcha (una sola vez):**
  1. Entrá a **Tus integraciones** de Mercado Pago Developers y creá una aplicación (producto: *Checkout Pro*). Tu cuenta de Mercado Pago tiene que estar verificada.
  2. En *Credenciales de producción* copiá el **Access Token** → variable `MP_ACCESS_TOKEN` en Vercel.
  3. En *Webhooks → Configurar notificaciones → Modo productivo* poné la URL `https://TU-DOMINIO/api/mercadopago/webhook`, marcá el evento **Pagos** y guardá. Copiá la **Firma secreta** → variable `MP_WEBHOOK_SECRET` en Vercel. Usá «Simular» para comprobar que responde 200.
  4. Redeploy en Vercel (las variables nuevas se leen al desplegar) y probá con un pago real chico (podés devolverlo desde Mercado Pago).
- **Costos:** Mercado Pago cobra comisión por cada pago (más IVA) y baja si aceptás esperar más días para recibir la plata; con dinero en cuenta es mucho menor que con tarjeta. Se configura en tu cuenta (*Costos y cuotas*) y las tarifas cambian: consultalas ahí. Publi-City no suma recargos.
- **Código:** `lib/mercadopago.ts` (API y firma), `lib/mercadopago-webhook.ts` (lógica del webhook), `app/api/mercadopago/webhook/route.ts`, `lib/mp-reconcile.ts`. Usa la API de preferencias de Checkout Pro; si más adelante migrás a la API de Orders, el cambio queda dentro de `lib/mercadopago.ts`.
- **Pruebas de la base:** `supabase/tests/seguridad.sql` ahora tiene 127 comprobaciones.

## Estructura

```
app/
  (auth)/            ingresar, registro, recuperar + sus Server Actions
  [slug]/            página pública de cada usuario
  admin/             panel de administración (resumen, usuarios, páginas, auditoría)
  panel/             panel del usuario (mis páginas, mi cuenta)
  panel/editor/[id]  editor visual de una página
  cuenta/nueva-clave crear contraseña nueva después del link del email
  auth/              confirmar links de email, OAuth y cerrar sesión
  api/e              registro de visitas y clics
  api/leads          formularios y avisos de stock
  api/editor/[id]    leer y guardar una página completa (para el editor visual)
  panel/dominio/[id] conectar un dominio propio
components/          formularios, página pública, íconos
components/editor/  pantallas del editor (bloques, diseño, ajustes, fotos)
lib/                 clientes de Supabase, permisos, auditoría, temas, formato
proxy.ts             refresca la sesión, protege rutas y atiende los dominios propios (reemplaza a middleware.ts en Next 16)
scripts/             crear administradores y cargar datos de ejemplo
supabase/
  migrations/        esquema completo, funciones, políticas y almacenamiento de fotos
  templates/         emails de confirmación, recuperación y cambio de email
  tests/             pruebas de seguridad de la base
```

## Qué sigue

1. **Cobros:** checkout con Mercado Pago y webhooks. Las tablas de pedidos, ítems, estados y secretos ya están.
