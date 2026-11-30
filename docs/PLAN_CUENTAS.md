# Fase C: cuentas (login con Google y correo propio)

Esta fase reemplaza el paso 6.4 de `docs/PLAN_MEJORAS.md`. Se dividió en subpasos porque casi
todo se hace **fuera del código** (Google Cloud, Supabase, un servicio de correo y Vercel) y
solo tú puedes entrar a esas cuentas.

**Reglas**

- Nunca pegues en el chat el *Client secret* de Google ni la *API key* del servicio de correo.
  Se pegan **solo** en Supabase. En `.env.local` y en Vercel van únicamente valores públicos.
- Haz un subpaso cada vez y avisa cuando termines (o manda una captura si algo falla).

| Subpaso | Quién | Estado |
|---|---|---|
| C1. Código (botón de Google, `/auth/callback`, reenviar confirmación) | Claude | **Hecho** |
| C2. Activar Google | Tú | **Hecho y probado (30-nov-2026)** |
| C3. Correo propio (SMTP) | Tú | **Hecho y probado con Brevo (30-nov-2026)**, plantillas en español |
| C4. Activar la confirmación de correo | Tú + Claude | **Decidido: se deja apagada (30-nov-2026)** |
| C5. Pruebas y cierre | Claude | **Hecho (30-nov-2026)**: 34 pruebas pasan |

---

## C1. Código (hecho)

- `src/app/login/page.tsx`: botón **«Continuar con Google»** (solo aparece si la variable
  `NEXT_PUBLIC_LOGIN_GOOGLE` vale `1`, así no se ve antes de configurarlo). Al crear cuenta, el
  enlace del correo vuelve a la app. Si alguien intenta entrar sin haber confirmado el correo,
  aparece **«Reenviar el correo de confirmación»**.
- `src/app/auth/callback/page.tsx`: aquí vuelve la persona después de Google o del enlace del
  correo. Abre la sesión y la lleva a la bienvenida (cuenta nueva) o a donde iba. Si el enlace
  venció o se abrió en otro navegador, lo explica y ofrece volver a entrar.
- `src/lib/rutas.ts`: `destinoSeguro()` y `urlCallback()`.
- `src/lib/errores.ts`: mensajes en español para «Google no activado» y «correo sin confirmar».

---

## C2. Activar Google

### Parte A: Google Cloud

1. Entra a <https://console.cloud.google.com> con tu cuenta de Google.
2. Arriba, en el selector de proyectos, toca **New project**. Nombre: `Dicehall`. Crear.
3. Menú ☰ → **APIs & Services** → **OAuth consent screen** (o **Google Auth Platform**).
4. Toca **Get started** y llena:
   - App name: `Dicehall`
   - User support email: tu correo
   - Audience: **External**
   - Contact information: tu correo
5. En **Branding** → **Authorized domains**, añade las direcciones **completas** (Google no
   acepta `vercel.app` ni `supabase.co` solos porque son dominios públicos):
   - `dnd-companion-lac.vercel.app`
   - `<tu-proyecto>.supabase.co` (la Project URL de Supabase → Project Settings → Data API,
     sin `https://`)
6. En **Data access** (scopes) deja solo los básicos: `openid`, `.../auth/userinfo.email` y
   `.../auth/userinfo.profile`. Con solo esos, Google no pide revisar la app.
7. En **Audience**, deja la app en **Testing** y añade en **Test users** tu Gmail y los de tus
   amigos (hasta 100). Solo ellos pueden entrar con Google. **Hecho el 30-nov-2026.**
   - Para publicarla para todos (*In production*), Google pide página de inicio, política de
     privacidad y términos: primero hay que crear `/privacidad` y `/terminos` en la app. No subir
     logo (obliga a una revisión de semanas).

### Parte B: la llave de Google

1. Abre otra pestaña con Supabase → tu proyecto `dnd-companion` → **Authentication** →
   **Sign In / Providers** → **Google**. Copia la **Callback URL** que aparece ahí (termina en
   `/auth/v1/callback`).
2. Vuelve a Google Cloud → **Clients** (o **Credentials**) → **Create client**.
3. Application type: **Web application**. Name: `Dicehall web`.
4. **Authorized JavaScript origins** → Add URI: `https://dnd-companion-lac.vercel.app`
5. **Authorized redirect URIs** → Add URI: pega la Callback URL de Supabase del paso 1.
6. Toca **Create**. Aparecen el **Client ID** y el **Client secret**. No cierres la ventana.

### Parte C: Supabase

1. En Supabase → **Sign In / Providers** → **Google**:
   - Activa **Enable Sign in with Google**.
   - Pega el **Client ID** y el **Client secret** (solo aquí).
   - **Save**.
2. **Authentication** → **URL Configuration** → **Redirect URLs**: comprueba que siguen estas
   tres (cubren la nueva página `/auth/callback`):
   - `https://dnd-companion-lac.vercel.app/**`
   - `http://localhost:3000/**`
   - `https://*.app.github.dev/**`

### Parte D: mostrar el botón

1. Vercel → proyecto → **Settings** → **Environment Variables** → **Add**:
   - Key: `NEXT_PUBLIC_LOGIN_GOOGLE`
   - Value: `1`
   - Environments: Production, Preview y Development
2. En el Codespace, añade esta línea al final de `.env.local`:
   `NEXT_PUBLIC_LOGIN_GOOGLE=1`
3. Sube los cambios (Sync Changes) para que Vercel vuelva a desplegar. Si ya estaban subidos:
   Vercel → **Deployments** → los tres puntos del último → **Redeploy**.

### Parte E: probar

1. Abre la app en el celular, en una ventana privada → **Entrar** → **Continuar con Google**.
2. Elige tu cuenta. Debes volver a Dicehall con la sesión abierta (si es tu primera vez, sale
   la bienvenida).
3. Si ya tenías cuenta con correo y contraseña con ese mismo Gmail, Supabase une las dos: verás
   tus mismos personajes.
4. Revisa en **Perfil** el nombre visible. Si sale vacío o raro, avísame: el trigger que crea
   `profiles` puede necesitar leer el nombre que manda Google.

---

## C3. Correo propio (SMTP)

Sin esto, Supabase solo manda correos a los miembros de su equipo y unos pocos por hora: ni
«Olvidé mi contraseña» ni «Confirma tu correo» llegan a los jugadores.

### Decisión que tienes que tomar

Los servicios de correo necesitan saber que el remitente es tuyo. Hay dos caminos:

| Opción | Costo | Cómo queda |
|---|---|---|
| **A. Dominio propio + Resend** (recomendada) | Dominio ≈ 10–15 USD al año; Resend gratis (3000 correos/mes, 100/día) | Correos desde `no-responder@tudominio.com`. Llegan bien y casi nunca a spam. |
| **B. Brevo con tu Gmail como remitente** | Gratis (300 correos/día) | Correos desde tu Gmail. Más fácil, pero es más probable que caigan en spam. Útil para la alfa. |

**Elegida: B (Brevo).** Hecho el 30-nov-2026: cuenta y remitente (tu Gmail) verificados; llave SMTP
en Supabase → Authentication → Emails → SMTP Settings (host `smtp-relay.brevo.com`, puerto 587,
usuario = el *Login* `…@smtp-brevo.com` de Brevo, contraseña = la llave SMTP); Rate Limits → 30
correos por hora. «Olvidé mi contraseña» llegó a la bandeja de entrada. Plantillas en español:
`docs/correos/` (asunto y dónde pegarlas al inicio de cada archivo).

Por si algún día se cambia a la opción A:

1. Comprar un dominio (por ejemplo en Cloudflare o Porkbun).
2. Crear cuenta en <https://resend.com> → **Domains** → **Add domain**.
3. Copiar en el DNS del dominio los registros que te muestra Resend (SPF y DKIM) y esperar a
   que diga **Verified**.
4. Resend → **API Keys** → crear una con permiso *Sending access*. No la pegues en el chat.
5. Supabase → **Authentication** → **Emails** → **SMTP Settings** → **Enable custom SMTP**:
   - Sender email: `no-responder@tudominio.com`
   - Sender name: `Dicehall`
   - Host: `smtp.resend.com` · Port: `465`
   - Username: `resend` · Password: la API key
6. Supabase → **Authentication** → **Rate Limits**: sube *Emails sent per hour* (por ejemplo a 30).
7. Supabase → **Emails** → **Templates**: pasar al español *Confirm signup* y *Reset password*
   (te daré el texto listo para pegar, con el estilo de Dicehall).
8. Probar «Olvidé mi contraseña» con un correo de un amigo.

---

## C4. Activar la confirmación de correo

> **Decisión del 30-nov-2026: Confirm email sigue apagado** para que las pruebas automáticas
> puedan crear cuentas sin mandar correos que reboten. Si algún día se activa, seguir la opción A
> de abajo (proyecto de Supabase solo para pruebas). El código ya está listo para ambos casos.

**Solo después de C3** (si no, nadie podrá crear cuenta: el correo no llegaría).

### Decisión que tienes que tomar: las pruebas automáticas

Las pruebas crean cuentas nuevas `prueba.*@example.com` y entran en el acto. Con la
confirmación activada:

- no podrían entrar (falta confirmar), y
- cada prueba mandaría un correo a una dirección que no existe, lo que daña la reputación del
  remitente y puede hacer que los correos reales vayan a spam.

| Opción | Qué implica |
|---|---|
| **A. Proyecto de Supabase solo para pruebas** (recomendada) | El plan gratis permite 2 proyectos. Se crea `dicehall-pruebas` con la confirmación apagada, se ejecutan ahí los mismos `.sql` y las pruebas usan sus llaves (un `.env.pruebas`). La app real queda protegida. |
| **B. Dejar la confirmación apagada** | Nada cambia. Cualquiera puede crear cuentas con correos inventados, pero «Olvidé mi contraseña» sí funcionará gracias a C3. |

### Pasos (cuando elijas)

1. Supabase → **Sign In / Providers** → **Email** → activa **Confirm email** → Save.
2. Las cuentas que ya existen no cambian: se crearon con la confirmación apagada y cuentan como
   confirmadas.
3. Prueba: crea una cuenta con otro correo tuyo → debe decir «¡Casi listo! Te enviamos un
   correo…» → toca el enlace en el **mismo navegador** → entras y sale la bienvenida.
4. Actualiza la sección 3 de `CLAUDE.md` («Confirm email» ya no está apagado).

---

## C5. Pruebas y cierre (Claude)

1. Prueba Playwright del botón de Google (solo que lleva a Google; el inicio de sesión real no se
   puede automatizar).
2. Prueba de `/auth/callback` con un enlace vencido → mensaje claro.
3. Según la decisión de C4: preparar `.env.pruebas` y el proyecto de pruebas, o nada.
4. `npm run pruebas`, actualizar `CLAUDE.md` (secciones 3, 4 y 8) y marcar 6.4 como hecho en
   `docs/PLAN_MEJORAS.md`.
