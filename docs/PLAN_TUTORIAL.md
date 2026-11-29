# Plan de diseño (fase P) y tutorial "Aprende a jugar" (fase T)

> Guardar en `docs/PLAN_TUTORIAL.md`. Cada paso está dividido en subpasos pequeños (P1.1, T1.1…),
> cada uno con su prompt listo para pegar en Claude Code. Haz **un subpaso a la vez**: pega el
> prompt, espera a que termine, prueba lo que te diga y solo entonces pasa al siguiente.
> Si algo falla, manda una captura.
>
> **Orden recomendado: primero la fase P y después la fase T.** Así el tutorial ya usa los
> sellos y marcos nuevos (por ejemplo, en la pantalla de victoria del combate).

# Fase P: personalización y diseño

## Qué vamos a construir

Cada personaje tendrá un **sello de raza** (el icono dorado tallado) dentro de un **marco propio
de su raza**, con su **runa de raza**. La hoja de personaje gana una cabecera tipo retrato que le
da identidad a cada héroe.

| Raza | Clave | Archivo del sello | Runa |
|---|---|---|---|
| Enano | enano | enano.png | ᛏ |
| Elfo | elfo | elfo.png | ᛇ |
| Mediano | mediano | mediano.png | ᛟ |
| Humano | humano | humano.svg | ᛗ |
| Dracónido (Draconato) | draconato | draconato.png | ᚦ |
| Gnomo | gnomo | gnomo.png | ᚲ |
| Semielfo | semielfo | semielfo.png | ᚹ |
| Semiorco | semiorco | semiorco.png | ᛒ |
| Tiefling | tiefling | tiefling.png | ᛉ |

Los sellos ya existen (vienen en `razas.zip`). Los marcos todavía no están aprobados: se generan
en el paso P3 con una herramienta de imágenes, igual que los sellos.

## Resumen de la fase P

| Paso | Subpasos | Qué hace |
|---|---|---|
| P1 | 2 | Subir los sellos y crear el componente SelloRaza |
| P2 | 3 | Usar el sello en la lista, el asistente, la sala y la mesa del DM |
| P3 | 3 | Marcos por raza: generarlos, subirlos y el componente MarcoRaza |
| P4 | 4 | Cabecera tipo retrato y más personalidad en la hoja |

## Paso P1: los sellos en el proyecto

### P1.1 Subir los archivos (lo haces tú)

1. Descomprime `razas.zip` en tu tableta. Quedan 9 archivos: 8 `.png` y `humano.svg`.
2. En el Codespace, en el explorador de archivos de la izquierda, abre la carpeta `public`.
3. Toca `public` con clic derecho (o mantén pulsado) → **New Folder** → escribe `razas`.
4. Clic derecho sobre `razas` → **Upload…** → elige los 9 archivos.
5. Comprueba que quedaron en `public/razas/` con estos nombres exactos (en minúsculas).
6. Haz commit y **Sync Changes**.

### P1.2 Componente SelloRaza

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P1.2.
Los sellos ya están en public/razas/ (8 .png y humano.svg).

1. Crea src/lib/razas/sellos.ts: para cada una de las 9 razas de RAZAS (lib/reglas), su clave,
   archivo del sello y runa, según la tabla de la fase P. Una función selloDeRaza(nombre)
   que use raza() de lib/reglas para aceptar los nombres viejos ("Draconato", "Tiefling") y
   devuelva null si la raza no está.
2. Crea src/components/SelloRaza.tsx: props raza y tamaño (px). Usa next/image con alt
   "Sello de <raza>". Si la raza no tiene sello, muestra el Emblema actual como respaldo.
3. Añade /razas/* a public/sw.js para que funcionen sin conexión y sube VERSION.
4. Compila y actualiza CLAUDE.md (sección 4: lib/razas, SelloRaza, public/razas).
```

## Paso P2: el sello en toda la app

### P2.1 Emblema de personaje

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P2.1.

Hoy details.emblema guarda "inicial" o una runa (lib/apariencia.ts). Añade la opción
"raza" (el sello de su raza):
- En /personajes/[id]/editar, la primera opción del selector de emblema es "Sello de raza".
- Los personajes nuevos usan "raza" por defecto (filaPersonaje en creador.ts).
- Los personajes que ya existen no cambian.
- En Emblema.tsx: si el emblema es "raza", pinta SelloRaza.
Compila y dime cómo probarlo editando un personaje.
```

### P2.2 El asistente de creación

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P2.2.

En el paso Raza del asistente (components/creador/PasoRaza.tsx), cada Opcion de raza muestra
su sello (64 px) y su runa a la izquierda del nombre. En el Resumen, el sello grande arriba.
Sigue funcionando en el modo rápido sin internet.
Compila y dime cómo verlo.
```

### P2.3 Lista, sala y mesa del DM

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P2.3.

Comprueba que el emblema "raza" se ve bien en: la lista de /personajes, la lista de jugadores
de la sala, MesaDM y la hoja de un jugador para el DM. Ajusta tamaños donde se vea mal
(mínimo 40 px en listas). Compila, corre npm run pruebas y dime qué pantallas revisar.
```

## Paso P3: marcos por raza

### P3.1 Generar los marcos (lo haces tú)

Usa la misma herramienta con la que hiciste los sellos y este brief:

```
Brief: nine race portrait frames for a D&D character sheet (Dicehall app)

Create nine ornamental frames, one per fantasy race, that will surround a race emblem
(a gold 10-sided seal). All nine must share one visual system so they read as one family.

Format
- Flat vector style, no gradients, no shadows, no glow, no 3D bevels.
- Colors only: gold #cfa74f, near-black #151120, small accents in teal #86e0d4.
- Square 1:1 canvas on a transparent background (or plain #151120 if transparency is not
  possible).
- The CENTER must be an empty circle covering about 55% of the width, so the seal fits
  inside. Nothing may cross into that circle.
- The frame should read clearly at 160 px. Bold shapes, no hairlines.

The nine frames
1. Dwarf: a square of carved stone blocks with iron rivets at the corners.
2. Elf: a ring of slender leaves and vines growing around the circle.
3. Halfling: a cozy round wreath of oak leaves and small acorns.
4. Human: a clean double ring with four small stars at the cardinal points.
5. Dragonborn: a ring of overlapping dragon scales with two horn-like spikes at the top.
6. Gnome: a large gear ring with precise teeth and small bolts.
7. Half-elf: a ring split in two halves: left half leaves (gold), right half plain stone,
   meeting with a small crack where they join.
8. Half-orc: a rough, jagged ring of bone and leather straps, with two crossed tusks below.
9. Tiefling: a gothic arch with two demonic horns rising from the top and small flames at
   the base.

Avoid: text or letters, realistic shading, busy backgrounds, any resemblance to official
Dungeons & Dragons or Wizards of the Coast artwork.

Output: nine separate files named marco-enano, marco-elfo, marco-mediano, marco-humano,
marco-draconato, marco-gnomo, marco-semielfo, marco-semiorco, marco-tiefling (PNG with
transparent background, at least 512 px, or SVG).
```

Si sale como una sola imagen con los nueve, envíamela aquí y yo los recorto, como hice con
los sellos.

### P3.2 Subir los marcos (lo haces tú)

Igual que en P1.1, pero en la carpeta `public/razas/marcos/`. Nombres: `marco-enano.png`,
`marco-elfo.png`, etc. Commit y **Sync Changes**.

### P3.3 Componente MarcoRaza

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P3.3.
Los marcos están en public/razas/marcos/ (marco-<clave>.png).

1. Añade el archivo del marco a cada raza en lib/razas/sellos.ts.
2. Crea src/components/MarcoRaza.tsx: props raza, tamaño y children. Pinta el marco y,
   centrado encima, el contenido (por defecto SelloRaza al 55 % del tamaño). Si no hay
   marco, un anillo dorado simple de respaldo.
3. Añade /razas/marcos/* a public/sw.js y sube VERSION.
Compila y dime cómo verlo.
```

## Paso P4: más personalidad en la hoja

### P4.1 Cabecera tipo retrato

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P4.1.

En HojaPersonaje.tsx, arriba de las pestañas, crea una cabecera tipo retrato
(components/hoja/CabeceraPj.tsx):
- MarcoRaza con el sello (≈ 140 px en el celular, ≈ 160 px en pantallas ≥ 640 px).
- Nombre del personaje en Uncial Antiqua, debajo "Raza · Clase" y el nivel en una piedra
  pequeña con Cinzel.
- La runa de la raza como marca de agua grande y tenue detrás del marco (decorativa,
  aria-hidden).
- El color del personaje (details.color) en un filo fino del marco.
Que no empuje la hoja: la cabecera ocupa como mucho un tercio de la pantalla del celular.
Compila y dime cómo verla.
```

### P4.2 Detalles rúnicos de la raza

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P4.2.

Detalles discretos según la raza del personaje, sin recargar:
- Los separadores entre secciones de la hoja llevan la runa de la raza al centro.
- En la pestaña Principal, el anillo de atributos lleva la runa de la raza arriba, pequeña.
- En la sala, la tirada compartida muestra el sello de raza de quien tiró (24 px).
Todo decorativo con aria-hidden. Compila y dime dónde mirar.
```

### P4.3 Simplificar la hoja (propuesta, sin implementar)

```
Lee CLAUDE.md (sección 8, pendiente 3: "Simplificar la hoja") y docs/PLAN_TUTORIAL.md.
Haz SOLO el subpaso P4.3. NO cambies código todavía.

Revisa la hoja actual y propón 2 o 3 cambios concretos para hacerla más fácil para
principiantes (por ejemplo: piedras con solo el modificador grande y la puntuación pequeña;
habilidades agrupadas y plegadas; barra de resultado más clara). Para cada uno: qué cambia,
por qué ayuda y qué tan grande es el trabajo. Espera a que yo elija.
```

### P4.4 Aplicar lo elegido y cerrar la fase P

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y fase P). Haz SOLO el subpaso P4.4.
De la propuesta de P4.3 elegí: [ESCRIBE AQUÍ LOS CAMBIOS QUE ELEGISTE].

Aplica solo esos cambios. Luego añade una prueba Playwright de que la cabecera con sello y
marco aparece en la hoja, corre npm run pruebas, actualiza CLAUDE.md (secciones 4, 7 y 8:
el pendiente 3 queda hecho) y dame un resumen de la fase P en pasos cortos.
```

---

# Fase T: tutorial "La Senda del Aventurero"

## Qué vamos a construir

Un camino de aprendizaje en la app, **"La Senda del Aventurero"**: una ruta de piedras rúnicas
donde cada piedra es una lección corta. Al completarla, la piedra se enciende en teal. Enseña dos
cosas a la vez: **cómo se juega D&D** y **cómo se hace eso mismo en Dicehall**.

- **Se aprende tirando dados de verdad**: cada regla tiene un "Pruébalo".
- **Usa a tu personaje**: si tienes una hoja, la lección habla de tus números.
- **Termina con un combate de práctica** contra un goblin, guiado turno a turno.
- **Es opcional**: se ofrece al registrarse y se vuelve a abrir desde Perfil.
- **Funciona sin internet** y también sin cuenta (modo rápido).

## Reglas para todos los subpasos de las fases P y T (Claude Code las lee aquí)

- **Haz SOLO el subpaso que te pidan.** No adelantes trabajo de subpasos siguientes.
- **Contenido:** solo **SRD 5.1** (Creative Commons BY 4.0), con palabras propias y sencillas
  para adolescentes que empiezan. **Nunca** copiar texto del Player's Handbook ni de otros libros
  oficiales, ni usar sus nombres de producto, arte o maquetación. Si una regla no está en el
  SRD 5.1 o hay duda, avisar en vez de inventarla.
- Medidas en metros (9 m = 30 pies), como el resto de la app.
- Estilo de Dicehall: piedras, runas, oro `#cfa74f` y teal `#86e0d4`; usar los componentes de
  `src/components` (Boton, Tarjeta, Encabezado, Pantalla, Opcion, ResultadoDado…), nunca
  repetir clases.
- Accesibilidad: controles de ≥ 44 px, foco visible, respetar `prefers-reduced-motion`.
- Al terminar cada subpaso: compilar (`npm run build`), corregir errores, actualizar `CLAUDE.md`
  si cambió la estructura, y explicar en pasos cortos qué cambió y cómo probarlo.
  Las pruebas completas (`npm run pruebas`) solo cuando el subpaso lo pida.

## Resumen

| Paso | Subpasos | Qué hace | ¿SQL? |
|---|---|---|---|
| T1 | 3 | Tipos, progreso local y crédito del SRD | No |
| T2 | 3 | Progreso guardado en la cuenta | Sí |
| T3 | 4 | Pantalla de la Senda y visor de lecciones | No |
| T4 | 3 | Capítulos 1 y 2: la mesa y el d20 | No |
| T5 | 4 | Capítulos 3, 4 y 5: hoja, combate, magia y descanso | No |
| T6 | 4 | Combate de práctica contra un goblin | No |
| T7 | 3 | Bienvenida, Perfil y enlaces desde la hoja | No |
| T8 | 3 | Pruebas, sin conexión y repaso final | No |

Total: 27 subpasos.

---

## Paso T1: base del tutorial

### T1.1 Tipos y estructura de capítulos

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (sección "Reglas para todos los subpasos").
Haz SOLO el subpaso T1.1.

1. Crea src/lib/tutorial/tipos.ts con:
   - Bloque, unión de:
     { tipo: "texto", texto: string }
     { tipo: "ejemplo", titulo: string, texto: string }
     { tipo: "regla", texto: string }
     { tipo: "pruebalo", formula: string, etiqueta: string, modo?: (el modo de ventaja de
       lib/dados), explicar: (r: Resultado) => string }
     { tipo: "pregunta", pregunta: string, opciones: string[], correcta: number, porque: string }
     { tipo: "enApp", texto: string, href?: string }
     { tipo: "tuPersonaje", texto: (pj: Pj) => string }
   - Leccion: { id, titulo, minutos, bloques: Bloque[] }
   - Capitulo: { id, titulo, runa, descripcion, lecciones: Leccion[] }
   Usa Resultado de lib/dados y Pj de components/hoja/hoja.
2. Crea src/lib/tutorial/contenido.ts con CAPITULOS: 6 capítulos (1 "La mesa", 2 "El d20",
   3 "Tu hoja", 4 "Combate", 5 "Magia y descanso", 6 "Tu primer combate"). Cada uno con una
   runa futhark que no repita las de los atributos ni las de las razas (tabla de la fase P),
   una descripción de una línea y una sola
   lección provisional con un bloque de texto "Pronto".
3. Compila y explícame qué creaste.
```

### T1.2 Progreso guardado en el dispositivo

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T1.2.

Crea src/lib/tutorial/progreso.ts:
- Tipo Progreso: { estado: "pendiente" | "omitido" | "en_curso" | "completado",
  hechas: string[], ultima?: string, actualizado: string (fecha ISO) }.
- Funciones: leerProgreso(), guardarProgreso(p), marcarHecha(idLeccion), reiniciarProgreso(),
  omitir(), siguienteLeccion() (primera lección no hecha según CAPITULOS) y porcentaje().
- Guardar en localStorage con la clave "dicehall:tutorial", todo envuelto en try/catch
  (igual que lib/bandeja.ts).
- Hook useProgresoTutorial() que use useMontado para no romper el HTML del servidor y que
  devuelva el progreso y las funciones.
Compila y explícame cómo funciona en pasos cortos.
```

### T1.3 Crédito del SRD

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T1.3.

1. Crea src/lib/tutorial/creditos.ts que exporte el crédito del SRD 5.1: una frase corta en
   español y el texto original en inglés:
   "This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by
   Wizards of the Coast LLC and available at
   https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed
   under the Creative Commons Attribution 4.0 International License available at
   https://creativecommons.org/licenses/by/4.0/legalcode."
2. Crea src/components/tutorial/CreditoSrd.tsx (texto pequeño, clase .apagado, enlaces reales).
3. Añádelo al final de /como-jugar.
4. Compila, corre npm run pruebas, actualiza CLAUDE.md (nueva carpeta lib/tutorial y
   components/tutorial) y dime cómo ver el crédito.
```

---

## Paso T2: progreso en la cuenta

### T2.1 El SQL

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T2.1. NO ejecutes nada
en Supabase: solo escribe el archivo.

Crea supabase/tutorial.sql que:
- Añada a profiles la columna tutorial jsonb not null default
  '{"estado":"pendiente","hechas":[]}'.
- Añada un CHECK: tutorial->>'estado' en (pendiente, omitido, en_curso, completado) y
  octet_length(tutorial::text) <= 8192.
- GRANT select, update (tutorial) on profiles to authenticated (sin GRANT sale "permission
  denied", ver CLAUDE.md).
- Revise la política de UPDATE de profiles: solo la fila propia (auth.uid() = id); créala si
  no existe, sin duplicar las que ya hay.
Explícame qué hace cada parte en frases cortas.
```

### T2.2 Ejecutar y comprobar el SQL (lo haces tú)

```
Lee CLAUDE.md y supabase/tutorial.sql. Haz SOLO el subpaso T2.2.

Escribe al final de supabase/tutorial.sql un bloque de comprobaciones comentadas, como en
los pasos 5.x, que yo pueda correr en el SQL Editor: que la columna existe, que el CHECK
rechaza un estado inválido, que el GRANT está, y que un usuario NO puede cambiar el
tutorial de otro (usa las cuentas prueba.*@example.com como en los pasos anteriores).
Luego dame instrucciones numeradas y cortas para: abrir Supabase → SQL Editor, pegar el
script, ejecutarlo y correr cada comprobación, diciendo qué resultado debo ver en cada una.
```

Cuando todo salga bien, dile a Claude Code: *"tutorial.sql ejecutado y verificado"* para que lo anote en `CLAUDE.md`.

### T2.3 Sincronizar con la cuenta

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). tutorial.sql ya está ejecutado y verificado
(anótalo en CLAUDE.md sección 5). Haz SOLO el subpaso T2.3.

En src/lib/tutorial/progreso.ts añade sincronización con profiles.tutorial:
- Si hay sesión (useUsuario), al cargar: leer profiles.tutorial y mezclar con el local:
  "hechas" se unen; para el estado gana el de "actualizado" más reciente.
- Al guardar: primero local, luego Supabase. Si no hay red, no mostrar error; marcar
  "pendiente de subir" y reintentar la próxima vez.
- Errores que sí haya que mostrar: con traducirError y useAviso.
- Sin sesión (modo rápido) todo sigue solo en el dispositivo.
Compila, corre npm run pruebas y dime cómo comprobar que el progreso pasa de un dispositivo
a otro.
```

---

## Paso T3: pantallas de la Senda

### T3.1 El mapa de la Senda

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T3.1.

Crea la ruta pública /aprender (src/app/aprender/page.tsx, fuera de (privado)):
- Encabezado "La Senda del Aventurero" y una frase corta.
- Barra de progreso con porcentaje() y botón "Continuar" a siguienteLeccion().
- Un camino vertical que serpentea (SVG) de piedra en piedra: cada lección es una piedra de
  10 lados (como Emblema) con la runa de su capítulo. Estados: hecha = borde y runa teal;
  siguiente = borde oro con un pulso suave (sin pulso con prefers-reduced-motion); el resto
  en piedra apagada. Todas se pueden abrir.
- Entre capítulos, su nombre y runa.
- Cada piedra es un enlace real (<a>, ≥ 44 px) a /aprender/[id] con aria-label
  "Lección: título" y ", hecha" si lo está.
- CreditoSrd al pie.
Compila y dime cómo verla en el navegador.
```

### T3.2 El visor de lecciones (bloques simples)

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T3.2.

1. Crea en src/components/tutorial/ los componentes de los bloques simples: BloqueTexto,
   BloqueEjemplo (tarjeta con título, como una escena de juego), BloqueRegla (destacada con
   runa) y BloqueEnApp (con enlace si trae href). Y un componente Bloques que elija el
   componente según el tipo (los tipos que aún no existan muestran nada).
2. Crea /aprender/[leccion]/page.tsx: título, minutos, los bloques, y al final un botón
   "Lección completada" que llama a marcarHecha y muestra "Siguiente lección" y "Volver a
   la Senda". En la última lección de un capítulo, un mensaje de capítulo terminado.
3. Si el id no existe, enlace de vuelta a /aprender.
Compila y dime cómo probarlo.
```

### T3.3 Bloques interactivos

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T3.3.

Crea en src/components/tutorial/ y conecta en Bloques:
- BloquePruebalo: botón grande "Tirar" que usa tirada()/tirarFormula de lib/dados con el
  modo si lo trae, muestra ResultadoDado animado y debajo explicar(resultado). Registra la
  tirada en el historial con registrar() de lib/bandeja y vibra como la BandejaDados.
- BloquePregunta: opciones con Opcion; al elegir, dice si acertó y muestra "porque". Nunca
  impide avanzar.
- BloqueTuPersonaje: si hay sesión y personajes propios (filtra por owner_id), un selector
  pequeño "Usar a…" que recuerda el último en localStorage; usa calculos() de hoja.ts. Sin
  sesión o sin personajes, no se muestra.
Añade una lección de prueba temporal en contenido.ts con un bloque de cada tipo para verlos.
Compila y dime cómo probarlos.
```

### T3.4 Sin conexión

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO el subpaso T3.4.

1. Añade /aprender y las páginas de lecciones a public/sw.js para que se guarden sin
   conexión (como /como-jugar y /rapido). Sube VERSION.
2. Quita la lección de prueba temporal del subpaso anterior.
3. Compila, corre npm run pruebas, actualiza CLAUDE.md (rutas nuevas, components/tutorial)
   y dime cómo comprobar que /aprender abre sin internet.
```

---

## Paso T4: capítulos 1 y 2

Reglas de escritura para T4 y T5 (Claude Code las lee aquí): tuteo, frases cortas, ejemplos
concretos y divertidos; cada lección de 3 a 6 minutos y máximo unas 250 palabras de texto;
al menos un "pruebalo" o una "pregunta"; un bloque "enApp" con dónde se hace eso en Dicehall.

### T4.1 Capítulo 1 "La mesa"

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T4.1.

Escribe en contenido.ts las lecciones del capítulo 1 "La mesa":
  1.1 Qué es un juego de rol (contar una historia juntos; nadie "gana").
  1.2 El Dungeon Master y los jugadores (quién hace qué).
  1.3 Cómo fluye una partida (el DM describe, tú dices qué haces, los dados deciden).
  1.4 Jugar en Dicehall: en persona o a distancia (salas con código, tiradas visibles).
Compila y muéstrame los títulos y un resumen de una línea de cada lección.
```

### T4.2 Capítulo 2 "El d20" (primera mitad)

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T4.2.

Escribe en contenido.ts estas lecciones del capítulo 2 "El d20":
  2.1 Los dados (d4, d6, d8, d10, d12, d20, d100) → pruébalo: tirar algunos.
  2.2 La prueba de característica: d20 + modificador contra una CD (fácil 10, media 15,
      difícil 20) → pruébalo con "1d20+3", explicando si supera 10, 15 y 20.
  2.3 Ventaja y desventaja (2d20, el mayor o el menor; no se acumulan) → pruébalo con
      ventaja.
Revisa cada regla contra el SRD 5.1. Compila y muéstrame un resumen.
```

### T4.3 Capítulo 2 "El d20" (segunda mitad)

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T4.3.

Escribe en contenido.ts:
  2.4 El 20 natural y el 1 natural: en tiradas de ataque son crítico y fallo automático; en
      pruebas de característica y salvaciones NO son automáticos según el SRD 5.1.
      Explícalo claro, con una pregunta.
  2.5 Pruebas enfrentadas y ayudar (dos tiran a la vez; la acción Ayudar da ventaja).
Revisa contra el SRD 5.1, compila, corre npm run pruebas y dime cómo recorrer los
capítulos 1 y 2 en la app.
```

---

## Paso T5: capítulos 3, 4 y 5

Usa bloques "tuPersonaje" siempre que tenga sentido, con calculos() de `hoja.ts`, para que la
lección hable de los números reales del personaje.

### T5.1 Capítulo 3 "Tu hoja"

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T5.1.

Escribe en contenido.ts el capítulo 3 "Tu hoja":
  3.1 Los seis atributos y sus runas (Fuerza ᚢ, Destreza ᚱ, Constitución ᛁ, Inteligencia ᚨ,
      Sabiduría ᛞ, Carisma ᚠ); puntuación y modificador.
  3.2 Bono de competencia: cómo sube con el nivel y cuándo se suma.
  3.3 Habilidades: qué son y ejemplos de cuándo las pide el DM.
  3.4 Tiradas de salvación.
  3.5 Puntos de golpe, Clase de Armadura y velocidad.
  En enApp: mantener pulsado 0,5 s cualquier valor de la hoja muestra su explicación.
Revisa contra el SRD 5.1, compila y muéstrame un resumen.
```

### T5.2 Capítulo 4 "Combate" (primera mitad)

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T5.2.

Escribe en contenido.ts:
  4.1 Iniciativa y orden de turnos (enApp: Iniciativa en la sala).
  4.2 Tu turno: movimiento, una acción, acción adicional si algo te la da, y la reacción.
  4.3 Acciones comunes: Atacar, Correr, Destrabarse, Esquivar, Ayudar, Esconderse, Preparar.
Revisa contra el SRD 5.1, compila y muéstrame un resumen.
```

### T5.3 Capítulo 4 "Combate" (segunda mitad)

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T5.3.

Escribe en contenido.ts:
  4.4 Atacar: d20 + bono contra la CA; daño; el crítico dobla los dados de daño → pruébalo.
  4.5 Caer a 0 PG y salvaciones contra muerte: 10 o más es éxito; 3 éxitos te estabilizan,
      3 fallos es la muerte; un 1 natural cuenta como dos fallos; un 20 natural recuperas
      1 PG → pruébalo.
  4.6 Condiciones: las más comunes y dónde se marcan en la pestaña Combate.
Revisa contra el SRD 5.1, compila y muéstrame un resumen.
```

### T5.4 Capítulo 5 "Magia y descanso"

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T5.4.

Escribe en contenido.ts el capítulo 5:
  5.1 Trucos y conjuros; espacios de conjuro por nivel.
  5.2 CD de salvación de conjuros y ataque de conjuro (cómo se calculan).
  5.3 Concentración: un conjuro a la vez; salvación de Constitución al recibir daño.
  5.4 Descanso corto y largo (enApp: Descansos).
  5.5 Subir de nivel: XP o hitos (enApp: la guía de subida de nivel).
Revisa contra el SRD 5.1, compila, corre npm run pruebas y dime cómo recorrer los
capítulos 3 a 5.
```

---

## Paso T6: tu primer combate

### T6.1 La lógica del combate

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T6.1. Sin pantallas todavía.

Crea src/lib/tutorial/encuentro.ts con lógica pura (sin React), fácil de probar:
- Goblin del SRD 5.1: CA 15, 7 PG, velocidad 9 m, cimitarra +4 al impacto, 1d6+2 cortante;
  Huida ágil (Destrabarse o Esconderse como acción adicional).
- Héroe: desde un Pj (CA, PG, iniciativa, primer ataque de "attacks") o, si no hay, un
  guerrero de práctica (CA 16, 12 PG, ataque +5, daño 1d8+3).
- Estado del combate y funciones: tirarIniciativa, atacar (impacto, crítico, daño),
  esquivar, turnoGoblin, salvacionMuerte, y quién ganó. Cada función devuelve también un
  texto corto que explique el resultado ("17 + 5 = 22 contra CA 15: ¡impactas!").
- Las tiradas usan lib/dados, pero se puede pasar un tirador falso para pruebas.
Compila y explícame el flujo en pasos cortos.
```

### T6.2 La pantalla del combate

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T6.2.

1. Añade el tipo de bloque { tipo: "encuentro" } y crea src/components/tutorial/Encuentro.tsx
   que use lib/tutorial/encuentro.ts.
2. Al empezar: elegir héroe (personajes propios si hay sesión, o el guerrero de práctica).
3. Muestra a los dos combatientes con su vida y CA, el turno actual y un narrador de una o
   dos frases por paso.
4. Flujo: iniciativa (el jugador tira, la app tira por el goblin) → turnos → el jugador
   elige Atacar o Esquivar con botones grandes y tira; la app explica cada tirada.
5. El combate NO toca la hoja real (trabaja con una copia).
6. Usa ResultadoDado y vibración; respeta reduced motion.
Compila y dime cómo jugarlo.
```

### T6.3 Caer, levantarse y ganar

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T6.3.

En Encuentro.tsx:
- Si el héroe cae a 0 PG: practicar salvaciones contra muerte con el jugador tirando. El
  héroe nunca muere en el tutorial: al final llega un clérigo y lo levanta con 1 PG; explica
  que en una partida real lo decide el DM.
- Al ganar: pantalla de victoria con MarcoRaza y el sello del personaje (o el Emblema si
  no hay), "Has completado la Senda",
  progreso en "completado" y botones "Volver a la Senda" y "Ir a mis personajes".
- Botón "Repetir combate".
Compila y dime cómo probar perder y ganar.
```

### T6.4 Capítulo 6 en el contenido

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas y reglas de escritura de T4). Haz SOLO T6.4.

Escribe en contenido.ts el capítulo 6 "Tu primer combate":
  6.1 Preparación: qué vas a practicar (iniciativa, atacar, recibir daño) en pocas frases.
  6.2 El combate: un bloque "encuentro".
Compila, corre npm run pruebas, actualiza CLAUDE.md y dime cómo recorrer la Senda completa.
```

---

## Paso T7: integración en la app

### T7.1 Bienvenida al registrarse

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T7.1.

Crea /bienvenida dentro de (privado) con tres opciones grandes:
- "Aprender a jugar D&D" → estado en_curso y a /aprender.
- "Solo enséñame la app" → a /personajes (el recorrido de la hoja sigue como hasta ahora).
- "Ya sé jugar" → estado omitido y a /personajes.
Después de crear la cuenta (login en modo registro), ir a /bienvenida si el estado es
"pendiente", respetando ?siguiente= si existe. Las cuentas que ya existían no deben verla
de golpe: solo cuentas nuevas.
Compila y dime cómo probarlo con una cuenta de prueba nueva.
```

### T7.2 Perfil

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T7.2.

En /perfil añade una tarjeta "La Senda del Aventurero":
- Porcentaje de progreso.
- Botón "Continuar" (o "Volver a verla" si está completada).
- "Empezar de cero" con confirmación (reiniciarProgreso).
Mantén "Repetir el recorrido de la hoja" como está.
Compila y dime cómo probarlo.
```

### T7.3 Enlaces "Aprende más"

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T7.3.

1. Crea src/lib/tutorial/enlaces.ts: un mapa de temas (atributos, competencia, salvaciones,
   habilidades, CA, iniciativa, conjuros, descansos, muerte, condiciones) → id de lección.
2. En las explicaciones de mantener pulsado de la hoja (AYUDA en hoja.ts / Ayuda.tsx),
   añade un enlace "Aprende más" a la lección que corresponda.
3. En /como-jugar, arriba: "¿Prefieres aprender paso a paso?" con enlace a /aprender.
   En /rapido, un enlace pequeño a /aprender.
Compila, corre npm run pruebas, actualiza CLAUDE.md y dime cómo probar los enlaces.
```

---

## Paso T8: pruebas y cierre

### T8.1 Pruebas automáticas del flujo

```
Lee CLAUDE.md, docs/PLAN_TUTORIAL.md (reglas) y pruebas/LEEME.md. Haz SOLO T8.1.

Añade pruebas Playwright (usa ayudantes.ts):
- Registro nuevo → /bienvenida → "Aprender a jugar" → abre la Senda.
- "Ya sé jugar" → al entrar otra vez no aparece /bienvenida.
- Completar una lección enciende su piedra y Perfil muestra el porcentaje.
- El progreso aparece en otroDispositivo con la misma cuenta.
- Sin cuenta, /aprender funciona y guarda el progreso en el dispositivo.
Corre npm run pruebas y dime el resultado.
```

### T8.2 Pruebas del combate y sin conexión

```
Lee CLAUDE.md, docs/PLAN_TUTORIAL.md (reglas) y pruebas/LEEME.md. Haz SOLO T8.2.

1. Prueba unitaria de lib/tutorial/encuentro.ts con un tirador falso: impacto, fallo,
   crítico, daño y salvaciones contra muerte.
2. Prueba Playwright del combate de principio a fin (dados fijados solo en pruebas, nunca
   en producción).
3. Prueba sin conexión: /aprender y una lección abren desde la caché del service worker.
4. Prueba de que el crédito del SRD aparece en /aprender y /como-jugar.
Corre npm run pruebas y dime el resultado.
```

### T8.3 Repaso final

```
Lee CLAUDE.md y docs/PLAN_TUTORIAL.md (reglas). Haz SOLO T8.3.

1. Revisa todo el texto del tutorial: ortografía, tono, que no haya frases copiadas de
   libros oficiales y que todo sea SRD 5.1. Dame una lista de lo que corregiste.
2. Revisa accesibilidad: foco visible, ≥ 44 px, aria-labels en piedras y dados.
3. Compila, corre todas las pruebas, actualiza CLAUDE.md (secciones 4, 5 y 8) y escribe un
   resumen final de la fase T en pasos cortos.
```

---

## Después de terminar

- Pruébalo con tus amigos antes de la primera partida: pídeles que hagan la Senda solos y
  anota dónde se confunden.
- Ideas para una fase siguiente: más encuentros de práctica (un lobo, dos kobolds), lecciones
  por clase ("cómo jugar un pícaro") y una lección para el DM.
