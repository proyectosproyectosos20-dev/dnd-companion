# Dicehall: contexto del proyecto (traspaso)

> Pega este documento al inicio de un chat nuevo, o guárdalo en la raíz del repositorio como `CLAUDE.md` para que Claude Code lo lea solo.

## 1. Quién es el usuario y cómo trabajar con él

- Habla **español**. Es principiante en programación. **Desde el 30-nov-2026 trabaja en un computador con Windows 11**, con VS Code y Claude Code en local (carpeta `C:\Users\LENOVO\Music\Dicehall`, terminal PowerShell o Git Bash). Antes usaba una tableta Android con GitHub Codespaces; el Codespace ya no es el lugar de trabajo.
- **Git en el PC:** se sube con la cuenta dueña `proyectosproyectosos20-dev` (credencial guardada en Windows). La cuenta `Shantiago-bit` no tiene permiso en el repo. El autor de los commits está configurado solo para este repositorio.
- **Falta en el PC:** el archivo `.env.local` (con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `NEXT_PUBLIC_LOGIN_GOOGLE=1`); sin él no corren `npm run dev` ni `npm run pruebas`.
- El proyecto es para jugar **D&D 5e** con amigos adolescentes que empiezan. Debe ser fácil de entender y usar.
- Estilo de ayuda que ha funcionado: **pasos numerados y cortos**, un paso a la vez, código completo para pegar (no fragmentos sueltos, porque al pegar partes se cortó un archivo), y pedir captura cuando hay un error.
- Nunca pedir ni mostrar llaves secretas. Solo las llaves públicas van en `.env.local` y en Vercel.

## 2. Qué es Dicehall

- **Nombre:** Dicehall. **Idioma:** solo español por ahora.
- **Objetivo:** app web gratuita e instalable (PWA, lista desde el paso 1.4) para jugar D&D en persona (cada quien con su hoja y dados en su dispositivo) o a distancia (sala compartida con tiradas visibles para todos).
- Voz y video siguen en Discord.
- Contenido de reglas: solo **SRD 5.1** (Creative Commons). No copiar la hoja oficial de Wizards of the Coast, no usar arte ni marcas de Riot Games/Arcane.

## 3. Pila tecnológica y cuentas

- **GitHub:** repo privado `dnd-companion` (cuenta con verificación en dos pasos).
- **Vercel (Hobby):** despliegue automático en cada `Sync Changes`. Ya tiene el proyecto importado.
- **Supabase (Free):** proyecto `dnd-companion`. Auth por correo y contraseña, con **Confirm email apagado** (solo para la alfa).
- **Next.js 16.4.6** (App Router, Turbopack), **React**, **TypeScript**, **Tailwind CSS**, Node 24.
- Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `NEXT_PUBLIC_LOGIN_GOOGLE` (`1` = muestra "Continuar con Google"), en `.env.local` y en Vercel (Settings → Environment Variables).
- **Login con Google (activo y probado desde el 30-nov-2026, fase C2):** proyecto `Dicehall` en Google Cloud, cliente OAuth `Dicehall web` (origen: la URL de Vercel; redirect: la Callback URL de Supabase). La app está en modo **Testing**: solo entran los Gmail añadidos en Google Auth Platform → Audience → Test users (máx. 100). Para publicarla hacen falta páginas `/privacidad` y `/terminos`; no subir logo (obliga a una revisión). Si el Gmail ya tenía cuenta con correo y contraseña, Supabase las une.
  - **Lección aprendida (28-nov-2026):** en Vercel estaban como `SUPABASE_URL` y `SUPABASE_ANON_KEY` (sin `NEXT_PUBLIC_`), así que todos los despliegues fallaban con "Your project's URL and Key are required". Se crearon con el nombre correcto usando la CLI (`npx vercel env add`). Las viejas sin prefijo no se usan.
  - URL de producción: `https://dnd-companion-lac.vercel.app`. El Codespace estaba enlazado al proyecto de Vercel (carpeta `.vercel/`, ignorada por git); en el PC no hay enlace, Vercel despliega solo al subir a `main`.
- Supabase → Authentication → URL Configuration: Site URL con el enlace de Vercel, y Redirect URLs para Vercel, `http://localhost:3000/**` y `https://*.app.github.dev/**`.
- **Correos de Supabase (fase C3, 30-nov-2026):** salen por **Brevo** (SMTP `smtp-relay.brevo.com:587`, remitente el Gmail del usuario verificado en Brevo, nombre "Dicehall"; gratis hasta 300/día) con límite de 30 por hora en Supabase → Rate Limits. Plantillas en español en `docs/correos/` (Reset password y Confirm signup) ya pegadas en Supabase. "Olvidé mi contraseña" llega a la bandeja de entrada. **Confirm email sigue apagado** por decisión (ver fase C4). La URL `/nueva-contrasena` debe estar permitida en Redirect URLs (los patrones `/**` ya la cubren).
- Límites a recordar: Supabase gratis se pausa tras 1 semana sin uso.

## 4. Estructura del código (estado actual)

El proyecto usa `src/`. En `tsconfig.json` el atajo es `"@/*": ["./src/*"]`. (Hubo un problema por tener una carpeta `app` suelta en la raíz además de `src/app`; ya se unificó en `src/app`.)

```
src/
  app/
    globals.css          colores en :root y clases del estilo rúnico. Accesibilidad: todo control
                         táctil mide ≥ 44 px (clase .toque para enlaces/botones de texto,
                         .rejilla-44 para casillas); en ≥ 640 px la columna pasa a 36rem.
                         Utilidades de color:
                         .apagado .resaltado .peligro .runa. Nota: estas clases no están en
                         una capa de Tailwind, así que ganan a utilidades como `flex` o
                         `text-center`; para forzar una utilidad usar `!` al final (text-center!).
    layout.tsx           fuentes: Uncial Antiqua (--font-titulo), Cinzel (--font-numeros),
                         Alegreya (--font-cuerpo),
                         Noto Sans Runic (--font-runas)
    page.tsx             inicio con sello rúnico; con sesión salta a /personajes
    login/page.tsx       modos entrar / registro (?modo=registro) / recuperar contraseña;
                         vuelve a ?siguiente= tras entrar; con sesión salta directo. Al crear
                         cuenta con el tutorial sin empezar va a /bienvenida (pasa ?siguiente=).
                         "Continuar con Google" (signInWithOAuth) solo si NEXT_PUBLIC_LOGIN_GOOGLE
                         = "1". signUp lleva emailRedirectTo a /auth/callback; con el error
                         email_not_confirmed ofrece "Reenviar el correo de confirmación" (resend)
    auth/callback/page.tsx  vuelta de Google y del enlace "Confirma tu correo": espera la sesión
                         (el cliente canjea el código solo; no llamar exchangeCodeForSession) y
                         va a ?siguiente=, o a /bienvenida si la cuenta tiene < 24 h, el tutorial
                         local está pendiente y vacío y no la vio (dicehall:bienvenida:<id>).
                         Sin sesión o con ?error=: "No pudimos entrar" con vuelta a /login
    nueva-contrasena/page.tsx  destino del enlace de recuperación: pide la contraseña nueva
    rapido/              modo rápido SIN cuenta y sin internet (precargado en el SW):
      page.tsx           hoja temporal (abrir / crear otra) + BandejaDados con historial y
                         enlace "¿Primera vez? Aprende a jugar paso a paso ›" a /aprender
      nuevo/page.tsx     <Asistente> que guarda en el dispositivo
      hoja/page.tsx      <HojaPersonaje> con datos de lib/hojaLocal y aviso "Guardar en mi cuenta"
    como-jugar/page.tsx  guía para principiantes (qué es, la hoja, cómo tirar, sala, combate,
                         glosario), tarjeta "¿Prefieres aprender paso a paso?" → /aprender y al
                         final <CreditoSrd>; pública y precargada en el SW
    aprender/page.tsx    "La Senda del Aventurero" (pública, sin cuenta también): Encabezado,
                         <MapaSenda> y <CreditoSrd>. Precargada en el SW con todas sus lecciones
    aprender/[leccion]/page.tsx  lección (generateStaticParams: todas prerenderizadas); en
                         Suspense pinta <VisorLeccion id> (la lección se busca en el navegador
                         porque los bloques interactivos llevan funciones)
    sin-conexion/page.tsx  la muestra el service worker si no hay red y la página no está guardada
    manifest.ts          manifest de la PWA (nombre, colores, iconos, accesos directos)
    icon.svg, apple-icon.png   favicon e icono de iOS (convención de archivos de Next.js)
    (privado)/           grupo de rutas con sesión obligatoria (la URL no lleva "(privado)")
      layout.tsx         <Guardian> (protege todo el grupo) + barra de navegación inferior
      bienvenida/page.tsx          tras CREAR cuenta (login en modo registro), si el tutorial del
                                   dispositivo está "pendiente" y sin lecciones: Aprender a jugar
                                   D&D (en_curso → /aprender), Solo enséñame la app (→ destino) o
                                   Ya sé jugar (omitir → destino). destino = ?siguiente= o
                                   /personajes. Entrar con una cuenta existente nunca la muestra
      personajes/page.tsx          lista: emblema, raza · clase, barra de vida, nivel
      personajes/nuevo/page.tsx    usa <Asistente> y guarda en Supabase
      personajes/[id]/page.tsx     carga de Supabase + salas y pinta <HojaPersonaje>
      personajes/[id]/editar/      nombre, color, emblema, raza, clase, trasfondo, alineamiento;
                                   borrar con confirmación escribiendo el nombre
      personajes/importar/         pasa la hoja temporal del modo rápido a la cuenta
      salas/page.tsx               crear sala, unirse con código, mis salas
      salas/[id]/page.tsx          sala: código, jugadores (sello de raza 40 px y barra de XP), personaje,
                                   BandejaDados compartida, tiradas en vivo
      salas/[id]/PanelProgreso.tsx solo DM: modo XP/hitos, dar XP (a todos o a uno), subir/bajar
                                   nivel; usa dm_dar_xp y dm_cambiar_nivel; BarraXp
      salas/[id]/MesaDM.tsx        solo DM: vida, CA, condiciones e inspiración de todos, en vivo
                                   (Realtime sobre characters); enlaza a la hoja en solo lectura
      salas/[id]/AjustesSala.tsx   solo DM: nombre, código nuevo (dm_regenerar_codigo), expulsar
      salas/[id]/Iniciativa.tsx    orden de iniciativa en vivo (campaigns.iniciativa por Realtime):
                                   jugador tira/vuelve a tirar/se quita; DM añade monstruos (bono →
                                   la app tira), corrige números, Empezar/Siguiente/Atrás/Terminar;
                                   aviso y vibración "¡Es tu turno!". Tirar Iniciativa en la hoja
                                   con una sala elegida también la anota (ini_entrar)
      salas/[id]/ChatMesa.tsx      chat del grupo con las tiradas intercaladas (sello de raza de
                                   24 px de quien tiró, prop razas user_id → raza; tabla messages,
                                   Realtime; cada uno borra lo suyo, el DM cualquiera)
      salas/[id]/NotasSesion.tsx   notas de sesión: el DM escribe (se guardan solas), todos leen
                                   en vivo (campaigns.notas)
                                   Presencia: el canal de la sala usa Realtime presence (clave =
                                   user id) para el rombo "conectado" de cada jugador y del DM;
                                   cada cambio de presencia recarga la lista de jugadores; al elegir
                                   personaje se vuelve a anunciar (track) para que los demás lo vean
      salas/[id]/jugador/[pj]/     hoja de un jugador para el DM (HojaPersonaje soloLectura, en vivo)
                                   La sala tiene interruptor "Tirada secreta" (rolls.secret)
      dados/page.tsx               BandejaDados con historial (privado, funciona sin internet)
      perfil/page.tsx              nombre visible, correo, conteos, <TarjetaSenda>, Ayuda (Cómo jugar
                                   y Repetir el recorrido de la hoja), cerrar sesión
  components/            piezas visuales reutilizables (usar siempre en vez de repetir clases)
    creador/             asistente de creación en 5 pasos, sin saber dónde se guarda:
      Asistente.tsx      pasos, progreso y validación; prop alCrear(fila) → Promise<boolean>
      creador.ts         Borrador, calcular() (bonos, vida, CA sin armadura, velocidad,
                         salvaciones, habilidades), faltaEnPaso(), filaPersonaje()
      Paso*.tsx, comun.tsx   Raza (cada opción con sello de 64 px y runa), Clase, Atributos
                         (matriz/puntos/4d6), Habilidades, Resumen (sello en su MarcoRaza arriba)
    hoja/                hoja de personaje completa, sin saber de dónde vienen los datos:
      CabeceraPj.tsx     cabecera tipo retrato: MarcoRaza (140 px; 160 px en ≥ 640 px) con el
                         sello o el emblema elegido, runa de raza de marca de agua, filo del
                         color del personaje, nombre, raza · clase y nivel en piedra; ≤ 1/3 de pantalla
      HojaPersonaje.tsx  props pj, guardar, volver, enlaceEditar?, salas?, compartir?, aviso?,
                         soloLectura? (no guarda nada ni muestra la guía de nivel);
                         pestañas y barra de tiradas compacta (.barra-compacta, ~130 px):
                         ResultadoDado claro (o una pista) y una fila con BotonModo, sala
                         ("Solo yo" / "Sala: …") y "Más dados"
      hoja.ts            tipo Pj, COLUMNAS_PJ, calculos() (aplica overrides), ajuste(), AYUDA
      PestanaPrincipal.tsx   piedras (runa de la raza pequeña sobre la vida), 3 cuadros (Defensa =
                         CA, Iniciativa, Velocidad; los que no tiran explican al tocar con
                         useAyuda) y "Más datos" plegado (Bono de competencia, Percepción pasiva), tarjeta
                         "Lo que se te da bien" (salvaciones y habilidades competentes ordenadas
                         por bono, tocar = tirar) y grupos plegables por atributo (resumen
                         "Bueno en: …" o "Salvación y N habilidades, sin competencia");
                         SeparadorRuna entre anillo, datos y grupos
      SeparadorRuna.tsx  línea fina con la runa de la raza al centro (◆ si no hay); decorativo.
                         También entre la cabecera y las pestañas
      PestanaCombate.tsx     vida, salvaciones contra muerte, ataques, condiciones, agotamiento
      Descansos.tsx          corto (dados de golpe, pacto) y largo
      PestanaHistoria.tsx    personalidad, monedas, equipo, notas con guardado automático
      PestanaConjuros.tsx    CD, ataque, espacios, lista de conjuros
      EditorAtaque.tsx, EditorConjuro.tsx
      SubidaNivel.tsx    guía al subir de nivel (un nivel cada vez): vida (tirar o promedio),
                         competencia, mejora de característica (+2 / +1+1), novedades de clase
                         y de magia; guarda details.nivel_visto. Se abre sola si
                         level > nivel_visto; "Más tarde" deja un aviso en la hoja
    useMontado.ts        true solo en el navegador (evita diferencias con el HTML del servidor)
    Boton.tsx            variante oro | piedra | magia | peligro; con href es enlace; prop cargando
    Tarjeta.tsx          titulo, extra, lista (filas sin relleno), href u onClick
    Campo.tsx            Campo (input), Selector (select), AreaTexto (textarea que crece)
                         y CampoContrasena (botón Ver/Ocultar)
    RedirigirConSesion.tsx  si hay sesión guardada, salta a la ruta indicada
    Encabezado.tsx       volver, sobretitulo, titulo, centrado (con adorno de runas)
    Pantalla.tsx         columna principal; centrada, espacioAbajo (para la barra de dados)
    Cargando.tsx         anillo de runas girando
    Sesion.tsx           Guardian y useUsuario() (usuario con sesión; no llamar getUser en páginas).
                         Usa getSession (local) para que funcione sin internet.
    AppInstalable.tsx    RegistrarApp (registra /sw.js solo en producción), BotonInstalar,
                         AvisoSinConexion (franja arriba cuando se pierde la red)
    BarraNavegacion.tsx  Personajes, Salas, Dados, Perfil con iconos rúnicos SVG
    BandejaDados.tsx     dados d4…d100 (tocar = tirar; con fórmula escrita = añadir),
                         fórmula libre, Repetir recientes, SelectorModo, vibración, historial.
                         BotonModo: un botón que cambia Normal → Ventaja → Desventaja
    ResultadoDado.tsx    Dado (SVG con la forma de cada dado) y ResultadoDado animado:
                         gira ~0,5 s; 20 natural brilla, 1 natural tiembla. Prop claro: más
                         bajo y con explicar() en vez de la fórmula
    Opcion.tsx           tarjeta elegible (radio o checkbox; props compacta e icono a la izquierda)
    Ayuda.tsx            ProveedorAyuda + Pulsable: tocar = acción; mantener 0,5 s = explicación;
                         si la ayuda trae `ajuste`, muestra el panel para fijar el valor a mano;
                         si trae `aprende` (href), el enlace "Aprende más en la Senda ›". AYUDA,
                         ayudaSalvacion y ayudaAtributo (hoja.ts), habilidades, condiciones y
                         CD/ataque de conjuro ya lo llevan (aprende(tema) de lib/tutorial/enlaces)
    Recorrido.tsx        recorrido guiado: ilumina [data-recorrido="…"] paso a paso; se recuerda
                         en localStorage (dicehall:recorrido:<clave>); useRecorridoVisto(),
                         olvidarRecorrido(). La hoja lo muestra la primera vez (7 pasos);
                         Perfil tiene "Repetir el recorrido de la hoja"
    Emblema.tsx          emblema del personaje: sello de su raza (emblema "raza", con halo del
                         color del personaje; necesita la prop raza) o piedra de 10 lados con
                         inicial o runa en su color
    SelloRaza.tsx        sello dorado de la raza (next/image unoptimized); props raza, tam,
                         respaldo (si no hay sello, pinta el Emblema), decorativo (alt vacío)
    MarcoRaza.tsx        marco de retrato de la raza (decorativo) con children centrados encima;
                         por defecto SelloRaza al 55 % de tam. Sin marco: anillo dorado. El
                         tamaño va en la variable CSS --marco (una clase puede cambiarlo con
                         !important). Se usa en el Resumen del asistente (180 px) y en CabeceraPj
    Avisos.tsx           ProveedorAvisos (en layout) y useAviso(): avisar(texto, "info"|"exito"|"error")
    tutorial/            piezas del tutorial "La Senda del Aventurero":
      CreditoSrd.tsx     crédito del SRD 5.1 (español + inglés, enlaces de 44 px); al final de
                         /como-jugar
      MapaSenda.tsx      avance (n de 6 · %, barra .senda-progreso), botón Empezar/Continuar a
                         siguienteLeccion() (o Repasar si está completa) y el camino: SVG que
                         serpentea (columnas 50/74/50/26 %, viewBox estirado con trazo
                         non-scaling) con una piedra de 10 lados por lección (.senda-piedra:
                         hecha = teal, siguiente = oro con pulso sin reduced-motion, resto
                         apagada), rótulo de cada capítulo con su runa; cada piedra es un <Link>
                         a /aprender/[id] con aria-label "Lección: título[, hecha]"
      Bloques.tsx        conRunas(texto): runas con la letra rúnica (la del texto no las tiene),
                         **negrita** resaltada y saltos de línea "\n" respetados (.leccion-lineas). BloqueTexto, BloqueEjemplo (Tarjeta tipo escena), BloqueRegla (con la runa
                         del capítulo, .leccion-regla), BloqueEnApp ("En Dicehall" + enlace) y
                         Bloques (elige el componente según el tipo)
      BloquesInteractivos.tsx  BloquePruebalo (Boton "Tirar: …" → tirada() con modo, registrar()
                         en historial + vibración, ResultadoDado y, al parar el dado, explicar(r)),
                         BloquePregunta (Opcion compacta; acierto/fallo + porque; nunca bloquea),
                         BloqueTuPersonaje (solo con sesión y personajes propios por owner_id;
                         selector "Usar a" recordado en "dicehall:tutorial:pj"; sin sesión no
                         se ve)
      Encuentro.tsx      bloque { tipo: "encuentro" } (T6.2–T6.3), prop leccionId (Bloques la
                         recibe de VisorLeccion): elegir héroe (personajes propios con
                         usePersonajesTutorial o guerrero de práctica; trabaja con structuredClone,
                         nunca toca la hoja), fichas con vida/CA (la del turno se ilumina), narrador
                         aria-live, ResultadoDado de cada tirada (las del héroe van al historial con
                         registrar() y vibran), botones grandes Atacar / Esquivar, "Ver el turno del
                         orco", crónica plegable y "Repetir combate". A 0 PG: casillas de éxitos y
                         fallos + "Tirar salvación contra muerte"; con 3/3 → "¡Que llegue la
                         clériga!" (levantar, 1 PG; nadie muere). Victoria: MarcoRaza con sello (o
                         Emblema en anillo), marcarHecha(leccionId), "Has completado la Senda" si
                         el progreso queda completado, botones Volver a la Senda / Ir a mis
                         personajes / Repetir combate. tiradorDePrueba(): solo si
                         NEXT_PUBLIC_DADOS_PRUEBA es "1" (pruebas), lee window.__dadosPrueba
      VisorLeccion.tsx   título, "Capítulo N · nombre · min", bloques y "Lección completada"
                         (marcarHecha) → "Siguiente lección" (la de después en orden) y "Volver a
                         la Senda"; fin de capítulo con su runa; abrirLeccion al entrar; id
                         desconocido = "Lección no encontrada" con vuelta a /aprender
      TarjetaSenda.tsx   tarjeta de Perfil (T7.2): % y barra, en qué lección vas, botón Empezar /
                         Continuar (a siguienteLeccion) o Volver a verla si está completa, y
                         "Empezar de cero" con confirmación en la misma tarjeta (reiniciarProgreso)
      AprendeMas.tsx     enlace pequeño "Aprende más en la Senda ›" a aprende(tema); en las
                         tarjetas Descansos, Salvaciones contra muerte y Espacios de conjuro
      SincronizarTutorial.tsx  invisible, en (privado)/layout: sincroniza el progreso del
                         tutorial con la cuenta al entrar a cualquier página con sesión
  lib/
    dados.ts             dado(caras), tirarFormula(f, crítico, modo) con ventaja/desventaja,
                         tirada() → Resultado { etiqueta, formula, total, detalle, nat, caras,
                         modo, hora }, explicar(r) ("Sacaste 12 + 2 de bono", "Ventaja: 7 y
                         19, cuenta 19 · …"; otras fórmulas, el detalle), conBono(),
                         compartirTirada(), hora()
    bandeja.ts           historial de tiradas (localStorage, 30) y vibración; registrar()
    errores.ts           traducirError(): errores de Supabase en español claro
    rutas.ts             destinoSeguro(?siguiente=) (solo rutas internas) y urlCallback(destino)
    conjuros.ts          espacios() (completo/medio/pacto), cuantosConjuros(), tipo Conjuro,
                         formulaConNivel() (MOD y trucos ×2/×3/×4), CATALOGO (42 trucos y nv 1)
    combate.ts           ARMAS SRD (33), tipo Ataque, ataqueDesdeArma(), CONDICIONES, AGOTAMIENTO
    hojaLocal.ts         hoja temporal en localStorage ("dicehall:hoja-temporal"): leer, crear,
                         actualizar, borrar, filaDesdeLocal() para importarla a la cuenta
    niveles.ts           SUBCLASE (nivel y nombre por clase), nivelesMejora(), novedadesClase()
                         (rasgos SRD de niveles 2–5 explicados; luego aviso genérico)
    razas/sellos.ts      SELLOS por clave de RAZAS (archivo del sello, marco y runa de raza),
                         selloDeRaza(nombre) (acepta "Draconato"/"Tiefling"), ARCHIVOS_SELLOS,
                         ARCHIVOS_MARCOS
    apariencia.ts        COLORES (7) y EMBLEMAS ("raza", "inicial" + 12 runas) guardados en details.
                         Los personajes nuevos usan emblema "raza"; los viejos no cambian
    instalar.ts          guarda el evento beforeinstallprompt para el botón "Instalar app"
    tutorial/            "La Senda del Aventurero" (fase T de docs/PLAN_TUTORIAL.md):
      tipos.ts           Bloque (texto, ejemplo, regla, pruebalo, pregunta, enApp, tuPersonaje, encuentro),
                         Leccion { id único, titulo, minutos, bloques }, Capitulo { id, titulo,
                         runa, descripcion, lecciones }
      contenido.ts       CAPITULOS (6): La mesa ᚷ, El d20 ᛈ, Tu hoja ᛖ, Combate ᚺ, Magia y
                         descanso ᛃ, Tu primer combate ᛊ. Solo reúne las lecciones de capitulos/
                         (27 en total; todas cumplen las reglas de escritura de T4; texto revisado
                         en T8.3: SRD 5.1, tuteo + "ustedes", sin marcas)
      capitulos/mesa.ts  cap. 1 (T4.1): mesa-1 Qué es un juego de rol, mesa-2 El DM y los
                         jugadores, mesa-3 Cómo fluye una partida (pruébalo: forzar la puerta,
                         CD 10), mesa-4 Jugar en Dicehall. Reglas de escritura en PLAN_TUTORIAL
                         (T4): tuteo, 3–6 min, ≤ 250 palabras, interactivo + enApp
      capitulos/d20.ts   cap. 2 (T4.2): d20-1 Los dados (2d6, 1d100), d20-2 La prueba de
                         característica (CD 5/10/15/20/25/30; pruébalo 1d20+3 contra 10/15/20;
                         tuPersonaje), d20-3 Ventaja y desventaja (no se acumulan, se anulan),
                         d20-4 El 20 y el 1 naturales (automáticos solo en ataques; pruébalo
                         contra CA 15 del goblin), d20-5 Pruebas enfrentadas y ayudar (empate =
                         todo sigue igual; Ayudar = ventaja)
      capitulos/hoja.ts  cap. 3 (T5.1): hoja-1 Los seis atributos (modificador = (p−10)÷2),
                         hoja-2 El bono de competencia (+2…+6 por nivel), hoja-3 Las habilidades,
                         hoja-4 Las tiradas de salvación, hoja-5 Vida, armadura y velocidad. Todas
                         con tuPersonaje (calculos()) y enApp de "mantener pulsado 0,5 s"
      capitulos/combate.ts  cap. 4 (T5.2): combate-1 Iniciativa y turnos (d20 + Des, empates,
                         ronda ≈ 6 s), combate-2 Tu turno (movimiento partible, acción, acción
                         adicional solo si algo la da, reacción y ataque de oportunidad),
                         combate-3 Las acciones (Atacar, Correr, Destrabarse, Esquivar, Ayudar,
                         Esconderse, Preparar), combate-4 Atacar y hacer daño (pruébalo ataque
                         vs CA 15, daño 1d8+3 vs 7 PG del goblin y crítico 2d8+3), combate-5 Caer a
                         0 (salvaciones contra muerte; pruébalo 1d20 con 1 y 20 naturales;
                         Medicina CD 10), combate-6 Las condiciones (derribado, envenenado,
                         asustado, agarrado, cegado, inconsciente)
      capitulos/magia.ts cap. 5 (T5.4): magia-1 Trucos y conjuros (espacios por nivel; brujo
                         recupera en descanso corto), magia-2 CD (8 + comp. + mod) y ataque de
                         conjuro, magia-3 La concentración (CD 10 o mitad del daño), magia-4
                         Descansar (corto ≥ 1 h con dados de golpe; largo ≥ 8 h), magia-5 Subir de
                         nivel (XP o hitos). magiaDe(pj) respeta overrides cd/ataque_conjuros
      capitulos/primerCombate.ts  cap. 6 (T6.4): primer-combate-1 Preparados para luchar (qué se
                         practica, pregunta de CA 13, tuPersonaje), primer-combate-2 ¡El orco
                         ataca! (bloque "encuentro"; ganar marca la lección y, si era la última,
                         completa la Senda)
      progreso.ts        progreso en localStorage "dicehall:tutorial": Progreso { estado
                         pendiente|omitido|en_curso|completado, hechas[], ultima?, actualizado
                         ISO }; leerProgreso, guardarProgreso, marcarHecha (la última → completado),
                         abrirLeccion, reiniciarProgreso, omitir (conserva lo hecho),
                         siguienteLeccion, porcentaje; hook useProgresoTutorial() (inicial hasta
                         montar, se sincroniza entre componentes y pestañas).
                         Con sesión (getSession, también fuera de Guardian) se sincroniza con
                         profiles.tutorial: mezclar() une "hechas" y el estado/ultima los pone el
                         "actualizado" más reciente; guardar = local y luego subir(). Sin red no
                         avisa: deja "dicehall:tutorial:pendiente" = "1" y reintenta al cargar o al
                         volver la red; otros errores con traducirError + useAviso. El campo local
                         `cuenta` evita mezclar el progreso de otra cuenta (lo hecho sin cuenta
                         sí se suma). useSincronizacion() engancha todo. sincronizarConCuenta lee
                         el progreso local DESPUÉS de traer el remoto (si no, pisaba lo elegido
                         mientras llegaba la respuesta)
      encuentro.ts       combate de práctica (T6.1), lógica pura con Tirador inyectable. Enemigo:
                         ORCO del SRD 5.1 (CA 13, 15 PG, 9 m, ini +1, gran hacha +5 1d12+3,
                         Agresivo: carga como acción adicional en su primer turno). Se eligió en
                         vez del goblin (7 PG: caía de un golpe); el "jefe goblin" NO está en el
                         SRD 5.1. Héroe desde Pj (CA, PG máx., iniciativa, primer ataque o
                         puñetazo) o guerrero de práctica (CA 16, 12 PG, +5, 1d8+3). Estado
                         { heroe, enemigo, fase iniciativa|combate|caido|victoria|rescate, orden,
                         turno, ronda, esquivando, muerte }; tirarIniciativa, atacar, esquivar,
                         turnoEnemigo, salvacionMuerte, levantar (1 PG), ganador. Cada una
                         devuelve { estado, texto, tiradas } (Tirada con dados y `de`)
      enlaces.ts         TEMAS (atributos, competencia, habilidades, salvaciones, ca, vida,
                         velocidad, iniciativa, muerte, condiciones, conjuros, cdConjuros,
                         descansos) → id de lección; aprende(tema) = "/aprender/<id>". Solo ids
                         (no importa el contenido); una prueba comprueba que existen
      creditos.ts        crédito del SRD 5.1: CREDITO_ES (frase corta), CREDITO_EN (texto de la
                         licencia, sin cambios), URL_SRD, URL_LICENCIA
pruebas/                 pruebas automáticas con Playwright (ver pruebas/LEEME.md):
                         npm run pruebas (compila, arranca en :3100 y prueba), pruebas:vercel,
                         pruebas:informe. ayudantes.ts: registrar (devuelve el correo; pasa la
                         bienvenida con pasarBienvenida), entrar,
                         crearPersonaje, crearSala,
                         unirseASala, otroDispositivo, principal (main visible), tarjeta(título).
                         34 pruebas: cuenta y hoja, sala con 2 dispositivos, modo rápido, seguridad,
                         guía y recorrido, sellos y marcos de raza, cabecera de la hoja con
                         marco y sello + "Lo que se te da bien" + barra clara, progreso del
                         tutorial entre dos dispositivos y la bienvenida (07-tutorial), lógica del combate de
                         práctica contra el orco con dados trucados (08-encuentro), la Senda sin
                         cuenta y con cuenta + Perfil (09-senda), combate en pantalla con dados
                         fijados + Senda sin conexión + crédito del SRD (10-combate-y-sin-conexion), botón de Google y /auth/callback (11-cuentas; la de Google se salta si NEXT_PUBLIC_LOGIN_GOOGLE no es 1). En Windows funciona igual: la variable va en webServer.env y pruebas:vercel se detecta por npm_lifecycle_event.
                         Dados fijados: playwright.config compila con NEXT_PUBLIC_DADOS_PRUEBA=1 y
                         la prueba pone window.__dadosPrueba; next.config.ts la deja en "0" fuera
                         de las pruebas, así el código de prueba no existe en Vercel sinRecorrido(page) evita que el recorrido tape la hoja.
playwright.config.ts     Pixel 7, 1 worker, carga .env.local; PRUEBAS_URL para probar otra URL
public/
  sw.js                  service worker escrito a mano (páginas: red primero; /_next/static:
                         caché primero). Si cambia su lógica, subir VERSION. No pasa por Supabase.
                         VERSION v7: precarga /aprender y, con guardarLecciones(), cada
                         /aprender/<id> que enlace el mapa (las lecciones nuevas se guardan solas)
  razas/                 sellos de raza (300×300): enano, elfo, mediano, draconato, gnomo,
                         semielfo, semiorco, tiefling (.png) y humano.svg. Precargados en el SW
    marcos/              marcos de retrato por raza: marco-<archivo del sello>.png (512×512,
                         fondo transparente, centro vacío ≈55 %). Precargados en el SW
  iconos/                sello.svg y sello-maskable.svg (fuente) + PNG 192/512 normales y maskable
    reglas.ts            datos SRD 5.1 en español y cálculos:
                         ATRIBUTOS (con runa), HABILIDADES, tipos ClaveAtributo/ClaveHabilidad;
                         RAZAS (9, con subrazas, bonos, velocidad en m, rasgos; alias para
                         nombres viejos "Draconato"/"Tiefling"), raza(); CLASES (12: dado de
                         golpe, salvaciones, habilidades a elegir, armas/armaduras, conjuros),
                         clase(); TRASFONDOS (solo Acólito en el SRD); XP_POR_NIVEL,
                         nivelPorXp(), xpParaSubir(); MATRIZ_ESTANDAR, COMPRA_PUNTOS,
                         costePuntos(), atributosFinales(), vidaInicial(),
                         vidaPromedioPorNivel(), conjuros() (CD y ataque);
                         ALINEAMIENTOS, MONEDAS (ppt, po, pe, pp, pc con valor en po);
                         modificador(), bonoCompetencia(), texto()
    supabase/client.ts   createBrowserClient (@supabase/ssr)
```

La hoja calcula modificadores, bono de competencia, salvaciones, 18 habilidades, iniciativa, percepción pasiva y CD de conjuros; permite marcar competencias y editar vida y CA; tira d20 con ventaja o desventaja y comparte la tirada en la sala elegida.

## 5. Base de datos (Supabase, esquema `public`)

**Ya creadas y probadas**
- `profiles` (id → auth.users, display_name). Se llena con un trigger al registrarse.
- `characters`: `owner_id`, `name`, `race`, `class`, `background`, `alignment`, `level` (1-20), `experience`, `abilities` (jsonb: str, dex, con, int, wis, cha), `proficiencies` (jsonb: saves[], skills[]), `hp_max`, `hp_current`, `hp_temp`, `armor_class`, `speed_m`, `inspiration`, `attacks`, `equipment`, `coins`, `personality`, `details`, `spells`, `overrides` (ajustes manuales), `created_at`, `updated_at`.
- RLS activo: cada usuario ve y edita solo lo suyo (verificado con una segunda cuenta).
- **Lección aprendida:** además de RLS hay que dar `GRANT` a `authenticated`. Sin eso aparece "permission denied for table".

**Parte 1 de salas: ejecutada y verificada** (28-nov-2026, con cuentas de prueba)
- `campaigns` (name, code único de 6 caracteres, dm_id, progress_mode 'xp' o 'hitos').
- `campaign_members` (campaign_id, user_id, character_id).
- `rolls` (campaign_id, user_id, character_name, label, detail, total, natural_roll) con **Realtime** activado.
- Funciones `is_member(uuid)`, `create_campaign(p_name)` y `join_campaign(p_code)` (security definer, sin acceso anónimo).
- Políticas: solo miembros o DM ven salas, miembros y tiradas; solo se tira a nombre propio en salas propias.
- `create_campaign` devuelve la fila de la sala; `join_campaign` devuelve el id (uuid) y acepta minúsculas. El DM no queda como miembro.
- Realtime sobre `rolls` funciona. Los miembros pueden borrar su fila (salir) y el DM puede editar/borrar la sala.
- Por RLS cada usuario solo ve su propio `profiles` y sus `characters`.

**Parte 2 de salas: `supabase/salas_parte2.sql`** (ejecutada y verificada el 28-nov-2026)
- `campaign_roster(p_campaign)`: lista de la sala con nombre visible y personaje de cada jugador (solo para DM y miembros).
- Trigger `member_character_owner`: en una sala solo se puede elegir un personaje propio.
- `supabase/velocidad_decimal.sql`: `speed_m` es numeric(4,1) para guardar 7,5 m (ejecutado y verificado el 28-nov-2026).
- `characters.details` guarda `{ raza, subraza, clase, trasfondo, metodo_atributos, atributos_base, color, emblema, combate: { muerte: {exitos, fallos}, condiciones[], agotamiento } }`.
- `characters.attacks` es una lista de `Ataque` ({ id, nombre, atributo, competente, dano, tipo, extra, notas }). `hp_temp` e `inspiration` se usan en Combate.
- En `rolls`, las tiradas de daño van con `natural_roll` null.
- `personality` = { traits, ideals, bonds, flaws }; `equipment` es texto libre; `coins` = { pc, pp, pe, po, ppt }; las notas van en `details.notas`.
- `guardar()` de la hoja devuelve Promise<boolean> (true si se guardó).
- `spells` = { lista: Conjuro[], usados: { "1": 2 } } (espacios gastados por nivel).
- `overrides` = valores fijados a mano: claves "competencia", "iniciativa", "pasiva", "salv:<attr>", "hab:<habilidad>", "cd_conjuros", "ataque_conjuros". Se marcan con ✎ (clase CSS `.manual`). Las puntuaciones de atributo se cambian directamente en `abilities`.
- `details.dados_golpe_usados` cuenta los dados de golpe gastados.
- `details.nivel_visto` = último nivel cuya guía de subida repasó el jugador (si falta, cuenta como 1).
- Borrar un personaje que está en una sala deja `campaign_members.character_id` en null (el jugador sigue en la sala).
- **`supabase/nivel_y_xp.sql`** (paso 5.1, ejecutado y verificado con 15 comprobaciones el 28-nov-2026): trigger `proteger_nivel_xp` (el dueño no cambia nivel/XP; al crear, nivel 1 y 0 XP; se permite si auth.uid() es null = SQL Editor), `nivel_por_xp()`, `xp_de_nivel()`, `dm_dar_xp(sala, pj, xp)` y `dm_cambiar_nivel(sala, pj, ±n)` (security definer; comprueban que quien llama es el DM y el personaje está en la sala; activan `dicehall.dm_ok` solo dentro de su transacción), y `campaign_roster` con `character_experience`.
- **`supabase/panel_dm.sql`** (paso 5.3, ejecutado y verificado con 17 comprobaciones el 28-nov-2026): `es_dm_de_sala()`, `es_dm_del_personaje()`; política SELECT `dm_ve_personajes_de_su_sala` en characters (el DM solo ve, no edita); characters añadida a la publicación de Realtime; `rolls.secret` + política RESTRICTIVE `tiradas_secretas` (secreta = solo quien tiró y el DM); `dm_regenerar_codigo(sala)` y `dm_expulsar(sala, usuario)`.
- **`supabase/iniciativa.sql`** (paso 5.4, ejecutado y verificado con 17 comprobaciones el 28-nov-2026): columna `campaigns.iniciativa` jsonb { ronda, turno (id), entradas ordenadas }; campaigns en Realtime; funciones `ini_entrar`, `ini_monstruo`, `ini_quitar`, `ini_cambiar_total`, `ini_avanzar(±1)`, `ini_terminar` (security definer, bloquean la fila con FOR UPDATE; internas `ini_cargar`, `ini_escribir`, `ini_ordenar`).
- **`supabase/chat_y_notas.sql`** (paso 5.5, ejecutado y verificado con 13 comprobaciones el 28-nov-2026): tabla `messages` (campaign_id, user_id, author_name, body ≤500, created_at) con RLS (`esta_en_sala()`: ver y escribir solo DM y miembros; borrar el autor o el DM) y en Realtime; columna `campaigns.notas` (≤10.000) con grant de select/update (la política de la tabla ya limita la edición al DM).
- **`supabase/tutorial.sql`** (pasos T2.1–T2.2, ejecutado y verificado con 5 comprobaciones el 29-nov-2026; lo usa lib/tutorial/progreso.ts desde T2.3): columna `profiles.tutorial` jsonb not null default `{"estado":"pendiente","hechas":[]}` con CHECK `profiles_tutorial_valido` (estado pendiente|omitido|en_curso|completado, hechas es lista, ≤ 8 KB); `grant select` y `grant update (tutorial)` a authenticated; política `perfil_propio_update` (auth.uid() = id) solo si no había ya una de UPDATE; al final 5 comprobaciones con ✓/✗ (columna, CHECK, GRANT, A no cambia el de B, A sí el suyo) que se deshacen solas; probado en un Postgres local con Docker.
- **Ojo:** desde 5.3 el DM puede leer hojas ajenas, así que las listas de "mis personajes" filtran por `owner_id`.
- `supabase/limpiar_pruebas.sql` (opcional) borra las cuentas `prueba.*@example.com` usadas en pruebas.

## 6. Decisiones de producto

- **Versión 1 (alfa):** cuentas, hoja de personaje, dados virtuales, salas con código, modo presencial y remoto, panel básico del DM, diseño responsivo/PWA.
- **Fuera por ahora:** guía de reglas interactiva, mapas con fichas, bestiario/SRD completo, voz y video, otros idiomas.
- **Cálculo automático con ajuste manual** (campo `overrides`).
- **Niveles:** personaje nuevo en nivel 1; opción "Avanzado" para crear de nivel superior con aprobación del DM.
- **Experiencia:** solo la da el DM. Dos modos por campaña: por XP (sube solo con la tabla oficial: 300, 900, 2700...) o por hitos (el DM sube el nivel directo). Al subir de nivel se recalculan competencia, salvaciones, habilidades y CD de conjuros, y se avisa al jugador de sus pendientes.
- **Hoja con 4 pestañas:** Principal, Combate, Personaje/Historia, Conjuros.

## 7. Estilo visual

Referencias: **boceto A** (Hextech dorado con cian, esquinas HUD) y **boceto B** (astrolabio rúnico). La app usa la versión B final: runas, piedras talladas irregulares y pocos círculos.

- Fondo `#151120`, panel `#1e1a2b`, oro `#cfa74f`, teal `#86e0d4`, texto `#efe4cc`, apagado `#b3a98f`.
- Títulos Uncial Antiqua, números Cinzel, texto Alegreya, runas Noto Sans Runic.
- Atributos como piedras de 10 lados alrededor de un anillo, con la vida en el centro. Runas por atributo: Fuerza ᚢ, Destreza ᚱ, Constitución ᛁ, Inteligencia ᚨ, Sabiduría ᛞ, Carisma ᚠ.
- **Identidad por raza (fase P, terminada el 29-nov-2026):** cada raza tiene sello dorado (`public/razas/`), marco de retrato (`public/razas/marcos/`) y runa: Enano ᛏ, Elfo ᛇ, Mediano ᛟ, Humano ᛗ, Dracónido ᚦ, Gnomo ᚲ, Semielfo ᚹ, Semiorco ᛒ, Tiflin ᛉ. La hoja abre con una cabecera tipo retrato (marco + sello, runa de marca de agua, filo del color del personaje) y usa separadores con la runa de la raza. Todo lo decorativo va con aria-hidden.
- Enlaces a los bocetos (privados de la cuenta original, pueden no abrir en otra): A `https://claude.ai/artifact/5X9k46hn7ULv9c8c8uYXuz` · B `https://claude.ai/artifact/JgXUVS7d51ozsxYxRufFyh`.

## 8. Pendientes, en orden

> El plan detallado de mejoras, con un prompt por paso, está en `docs/PLAN_MEJORAS.md`.
> **Plan `docs/PLAN_TUTORIAL.md` TERMINADO (30-nov-2026):** fase P (sellos y marcos por raza, cabecera tipo retrato, hoja simplificada) y fase T (tutorial "La Senda del Aventurero" en /aprender: 6 capítulos, 27 lecciones, combate de práctica contra un orco, bienvenida, Perfil, enlaces "Aprende más", sin conexión y 32 pruebas). Ideas para seguir, al final de ese archivo: más encuentros de práctica, lecciones por clase y una lección para el DM.
> **Tono de los textos:** tuteo al jugador y "ustedes" para el grupo (no "vosotros"), como el resto de la app ("celular"). No usar la marca "Dungeon Master": "DM" = "director de juego".

0. **Probar la Senda con los amigos** antes de la primera partida: que la hagan solos y anotar dónde se confunden.

1. ~~Confirmar SQL de salas~~ (hecho). ~~Parte 2 de salas: pantallas~~ (hecho). SQL parte 2 ejecutado. Falta: probar con amigos.
3. ~~Simplificar la hoja~~ (hecho en P4.4, 29-nov-2026: barra de tiradas compacta con la tirada explicada en palabras y botón de modo, y tarjeta "Lo que se te da bien"). La propuesta 2 de P4.3 (5 cuadros → 3: Defensa, Iniciativa, Velocidad; Competencia y Percepción pasiva plegadas en "Más datos") se hizo el 30-nov-2026.
4. ~~Corregir seguridad de nivel y XP~~ (hecho en el paso 5.1).
5. ~~Panel del DM: hojas de jugadores, XP o nivel, iniciativa~~ (hecho en 5.1–5.4).
6. Pestañas de la hoja (Combate, Historia, Conjuros), ajuste manual de valores calculados, ataques, equipo y monedas.
7. Modo rápido sin sala (presencial) y creador con opción "Avanzado".
8. ~~PWA instalable~~ (hecho). Login con Google y correo propio: **fase C en `docs/PLAN_CUENTAS.md`**. C1 (código) hecho el 30-nov-2026; C2 (Google) hecho y probado el 30-nov-2026; C3 (correo con Brevo y plantillas en español) hecho el 30-nov-2026; C4: se decidió dejar **Confirm email apagado** (las pruebas crean cuentas `prueba.*@example.com` y mandarían correos que rebotan; para activarlo, antes un proyecto de Supabase solo para pruebas). C5 hecho. **Fase C terminada.**
