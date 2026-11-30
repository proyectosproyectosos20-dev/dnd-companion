# Dicehall · Plan de mejoras por fases

Cómo usarlo: copia **un** prompt a la vez en Claude Code, espera a que termine y pruébalo. Marca la casilla cuando quede bien.
Todos los prompts asumen lo mismo: Claude lee `CLAUDE.md`, compila (`npm run build`), prueba en el navegador, actualiza `CLAUDE.md`, guarda en git y sube. Si un paso necesita SQL, Claude lo deja en `supabase/` y te explica cómo ejecutarlo.

Datos útiles ya comprobados: `equipment` es texto (no JSON); `coins` usa las claves `pc, pp, pe, po, ppt`; `personality` tiene `traits, ideals, bonds, flaws`; `attacks` es una lista JSON; `spells`, `details` y `overrides` son objetos JSON vacíos.

---

## Fase 1 · Base visual y navegación

- [x] **1.1 Sistema de diseño**
  > Crea componentes reutilizables en `src/components/` (Boton, Tarjeta, Campo, Encabezado con botón volver, Cargando, Aviso tipo toast) siguiendo el estilo rúnico de CLAUDE.md, y agrega la fuente Noto Sans Runic. Cambia todas las páginas para usarlos sin cambiar lo que hacen. Quita estilos repetidos.

- [x] **1.2 Navegación y estructura**
  > Agrega una barra de navegación inferior fija para usuarios con sesión (Personajes, Salas, Dados, Perfil) con iconos rúnicos simples en SVG. Crea una página Perfil (nombre visible, correo, cerrar sesión). Protege las páginas privadas en un solo lugar en vez de repetir la comprobación en cada una.

- [x] **1.3 Inicio y entrada**
  > Mejora el inicio: si ya hay sesión, ir directo a Personajes. En el login: botón para mostrar la contraseña, abrir directo en "Crear cuenta" desde el inicio, mensajes de error claros en español y opción "Olvidé mi contraseña" con página para poner una nueva.

- [x] **1.4 App instalable (PWA)**
  > Convierte Dicehall en una PWA instalable: manifest en español, iconos con el sello rúnico (192, 512 y maskable), color de tema, service worker que guarde la app para abrirla sin internet y una pantalla "Sin conexión". Verifica que Chrome en Android la ofrezca para instalar.

## Fase 2 · Creación de personajes

- [x] **2.1 Datos de reglas SRD**
  > Amplía `src/lib/reglas.ts` con datos SRD 5.1 en español: razas y subrazas (bonos de atributo, velocidad, rasgos cortos), clases (dado de golpe, salvaciones, cuántas y cuáles habilidades elige, si lanza conjuros y con qué atributo), el trasfondo Acólito, la tabla de XP por nivel y la matriz estándar. Solo contenido SRD.

- [x] **2.2 Creador guiado paso a paso**
  > Reemplaza el formulario de nuevo personaje por un asistente de 5 pasos con barra de progreso: 1) nombre y raza, 2) clase, 3) atributos (matriz estándar, compra por puntos o tirar 4d6 quitando el menor), 4) habilidades según la clase, 5) resumen. Calcula sola la vida inicial, salvaciones, velocidad y bonos raciales. Explica cada opción con una frase simple para principiantes.

- [x] **2.3 Editar, borrar y personalizar**
  > En la lista de personajes muestra una tarjeta más rica (inicial o emblema con color elegido, clase, nivel, vida). Agrega editar datos básicos y borrar personaje con confirmación.

## Fase 3 · Hoja de personaje

- [x] **3.1 Pestañas y pestaña Principal simplificada**
  > Divide la hoja en 4 pestañas (Principal, Combate, Historia, Conjuros) con pestañas fijas arriba. Simplifica Principal: piedras con runa y modificador grande (la puntuación pequeña), salvaciones y habilidades agrupadas por atributo y plegables, y una explicación corta al mantener pulsado.

- [x] **3.2 Pestaña Combate**
  > Crea la pestaña Combate: vida con botones Daño y Curar que piden la cantidad, vida temporal, CA, iniciativa, velocidad, salvaciones contra muerte, inspiración y condiciones (envenenado, derribado, etc.). Lista de ataques (guardada en `attacks`) con botones para tirar ataque y daño, que también se compartan con la sala.

- [x] **3.3 Pestaña Historia y equipo**
  > Crea la pestaña Historia: rasgos, ideales, vínculos y defectos (`personality`), trasfondo, alineamiento, notas, equipo (`equipment`, texto) y monedas (`coins`) con botones + y −. Guardado automático con indicador "Guardado".

- [x] **3.4 Pestaña Conjuros**
  > Crea la pestaña Conjuros (guardada en `spells`): CD de salvación y bono de ataque calculados según la clase, espacios de conjuro por nivel para marcar usados, y lista de conjuros conocidos/preparados con nivel y descripción corta. Si la clase no lanza conjuros, muestra un mensaje amable.

- [x] **3.5 Descansos y ajustes manuales**
  > Agrega Descanso corto (gastar dados de golpe) y Descanso largo (recupera vida y espacios). Agrega ajuste manual de cualquier valor calculado usando `overrides`, marcado con un pequeño símbolo para saber que no es automático.

## Fase 4 · Dados

- [x] **4.1 Bandeja de dados**
  > Crea una bandeja de dados reutilizable: fórmulas como `2d6+3`, ventaja/desventaja, animación del dado al tirar, críticos y pifias destacados, vibración opcional e historial de mis últimas tiradas. Úsala en la hoja, la sala y la página Dados.

- [x] **4.2 Modo rápido sin sala**
  > Haz funcionar "Jugar rápido, sin sala" del inicio: dados sin cuenta y una hoja temporal guardada en el dispositivo, con opción de guardarla en una cuenta después.

## Fase 5 · Salas y panel del DM

- [x] **5.1 Seguridad de nivel y XP**
  > Corrige la seguridad: el dueño no debe poder cambiar su propio nivel ni XP; solo el DM de una sala donde esté ese personaje (escribe el SQL en `supabase/`). En la sala, el DM da XP o sube niveles según el modo (XP o hitos) y el nivel sube solo con la tabla oficial.

- [x] **5.2 Subida de nivel para el jugador**
  > Cuando un personaje sube de nivel, muéstrale al jugador un aviso y una guía corta: tirar o tomar el promedio de vida, nuevo bono de competencia y pendientes según su clase.

- [x] **5.3 Panel del DM**
  > Crea el panel del DM dentro de la sala: ver las hojas de los jugadores (solo lectura, con el SQL necesario), vida y CA de todos de un vistazo, tiradas secretas visibles solo para el DM y ajustes de la sala (nombre, modo de progreso, regenerar código, expulsar jugador).

- [x] **5.4 Iniciativa en tiempo real**
  > Agrega un tracker de iniciativa compartido: cada jugador tira iniciativa con un botón, el DM agrega monstruos, ordena, marca el turno actual y la ronda; todos lo ven en tiempo real.

- [x] **5.5 Presencia, chat y notas**
  > En la sala muestra quién está conectado ahora, agrega un chat simple con las tiradas intercaladas y notas de sesión que escribe el DM y todos pueden leer.

## Fase 6 · Calidad y lanzamiento

- [x] **6.1 Revisión de experiencia**
  > Revisa toda la app en tamaño celular y tableta: textos, contraste, botones de al menos 44 px, mensajes vacíos y de error, y tiempos de carga. Arregla lo que encuentres y dame una lista de cambios.

- [x] **6.2 Pruebas automáticas**
  > Agrega pruebas con Playwright para los flujos principales (registro, crear personaje, crear sala, unirse, tirar y ver la tirada en la otra cuenta) y un comando simple para ejecutarlas.

- [x] **6.3 Guía para jugadores**
  > Crea una página "Cómo jugar" para principiantes: qué es cada parte de la hoja, cómo tirar, cómo entrar a una sala. Agrega un recorrido la primera vez que alguien abre la hoja.

- [x] **6.4 Cuentas y correo (necesita tu ayuda)**
  > Guíame paso a paso para activar el login con Google y la confirmación de correo con un servicio de correo propio en Supabase, y haz los cambios de código necesarios.
  > **Se dividió en la fase C: ver `docs/PLAN_CUENTAS.md`.**
