# Dicehall: Documento de planeación

> Compañero digital de D&D 5e en español para jugar con amigos, en persona o a distancia.

**Versión del documento:** 0.1 · **Estado:** planeación (sin código)

---

## 1. Visión

- **Nombre:** Dicehall
- **Objetivo:** una página/app gratuita y fácil de usar para que un grupo de amigos juegue D&D 5e, sentados en la misma mesa o cada uno en su casa.
- **Público:** adolescentes que empiezan en D&D, y su DM.
- **Idioma:** español (otros idiomas quedan para el futuro).
- **Principios:** pocas opciones por pantalla, lenguaje simple, botones grandes, funciona bien en celular y tableta, gratis.

## 2. Estilo visual: "Hextech dorado"

| Elemento | Valor |
|---|---|
| Fondo | `#0B0D14` (azul casi negro) |
| Paneles | `#151A26` |
| Acento principal | `#E0B654` (dorado) |
| Acento secundario | `#4FD8E8` (cian eléctrico, solo brillos y números de dados) |
| Títulos | Cinzel |
| Números y etiquetas | Rajdhani |
| Textos largos | Inter |

- Runas: líneas finas y angulares, hexágonos, círculos con muescas, dorado con brillo cian suave.
- Bordes dorados con esquinas cortadas; animaciones breves y ligeras.
- Dado d20 hexagonal que pulsa al tirar y brilla más con un 20 natural.
- **Aviso legal:** inspirado en la estética Hextech/Arcane, pero con runas y símbolos propios. No usar logos ni imágenes de Riot Games.

## 3. Herramientas y cuentas

| Servicio | Uso | Estado |
|---|---|---|
| GitHub | Código (repo privado `dnd-companion`) | Listo, con verificación en dos pasos |
| Vercel (Hobby) | Publicación de la página | Listo |
| Supabase (Free) | Base de datos, login, tiempo real | Proyecto creado |
| GitHub Codespaces | Programar desde la tableta | Pendiente |
| Discord | Voz y video del grupo | Se mantiene externo |

**Tecnología prevista:** Next.js + Tailwind CSS, PWA instalable, Supabase (Auth, Postgres, Realtime, Storage).

**Límites del plan gratis a recordar**
- Supabase pausa el proyecto tras 1 semana sin actividad (se reactiva con un clic).
- Vercel Hobby es solo para uso personal y no comercial.
- Codespaces da horas limitadas al mes.

## 4. Alcance de la versión 1 (alfa)

**Incluye**
1. Cuentas (correo o Google).
2. Hoja de personaje digital, propia y editable, con cálculo automático y ajuste manual.
3. Dados virtuales: d4, d6, d8, d10, d12, d20, d100, con modificadores, ventaja y desventaja, e historial.
4. Salas de juego con código, tiradas visibles para todos y chat simple.
5. Modo presencial (hoja y dados sin sala) y modo remoto (sala compartida).
6. Panel básico del DM: ver hojas, controlar iniciativa, dar XP o subir de nivel.
7. Diseño responsivo e instalable (PWA).

**Fuera por ahora**
- Creador de personajes guiado paso a paso
- Guía de reglas interactiva
- Mapas con fichas
- Bestiario y SRD completo
- Voz y video propios
- Otros idiomas

## 5. Hoja de personaje

Se diseña una hoja **propia** con los campos de la hoja oficial. No se copia el PDF de Wizards of the Coast, cuyo permiso es solo de uso personal.

**Pestañas:** Principal · Combate · Personaje · Conjuros

**Campos que escribe el jugador**
- Nombre del personaje y del jugador, clase y nivel, raza, trasfondo, alineamiento
- 6 atributos, casillas de competencia, inspiración
- CA, velocidad, PG máximos/actuales/temporales, dados de golpe, salvaciones contra muerte
- Ataques, monedas (PC, PP, PE, PO, PPT), equipo, rasgos, idiomas y competencias
- Personalidad, ideales, vínculos, defectos
- Aspecto físico (edad, altura, peso, ojos, piel, pelo), imagen, aliados, símbolo, historia, rasgos adicionales, tesoro
- Conjuros: clase lanzadora, aptitud mágica, trucos, niveles 1 a 9, espacios totales/gastados, preparados

**Campos calculados automáticamente**
- Modificadores de atributo
- Bonificador por competencia (según nivel)
- 6 salvaciones y 18 habilidades
- Iniciativa y Sabiduría (Percepción) pasiva
- CD de salvación y bonificador de ataque de conjuros

**Ajuste manual:** cualquier valor calculado se puede sobrescribir (por ejemplo, por un objeto mágico). Se guarda en un campo de ajustes.

**Tirada con un toque:** al tocar una habilidad, salvación, iniciativa o ataque se tira 1d20 con el bonificador ya sumado y la tirada pasa al historial.

## 6. Reglas de nivel y experiencia

- Personaje nuevo: **nivel 1** por defecto. Opción "Avanzado" para crear uno de nivel superior (con aprobación del DM).
- **Solo el DM** otorga experiencia. El jugador la ve, pero no la edita.
- El DM elige el modo de la campaña:
  - **Por experiencia:** el nivel sube solo al llegar a la cifra de la tabla oficial.
  - **Por hitos:** el DM sube el nivel directamente.
- Al subir de nivel se recalculan competencia, salvaciones, habilidades y CD de conjuros.
- El jugador recibe aviso "¡Subiste de nivel!" con pendientes: PG, rasgos nuevos, conjuros nuevos.

## 7. Pantallas

1. Inicio (entrar, registrarse, modo rápido sin sala)
2. Mis personajes
3. Crear personaje (con opción "Avanzado")
4. Hoja del personaje (4 pestañas)
5. Panel de dados (flotante en todas las pantallas)
6. Unirse o crear sala (con código)
7. Sala de juego (tiradas, chat, iniciativa, jugadores)
8. Panel del DM

## 8. Base de datos (Supabase)

| Tabla | Contenido |
|---|---|
| `profiles` | Usuario y nombre visible |
| `characters` | Atributos, nivel, XP, PG, CA, etc. como columnas; ataques, equipo y conjuros como JSON; `overrides` para ajustes manuales |
| `campaigns` | Nombre, código, DM, modo de progreso (XP o hitos) |
| `campaign_members` | Jugador y personaje en cada campaña |
| `rolls` | Historial: quién, qué, resultado, hora |
| `combat_state` | Orden de iniciativa y turno actual |

**Seguridad (RLS)**
- Cada jugador edita solo sus personajes.
- Nivel y XP dentro de una campaña los controla el DM.
- El DM de una sala puede ver las hojas de sus jugadores.
- Nunca subir claves secretas a GitHub: usar variables de entorno.

## 9. Aspectos legales

- Contenido de reglas: usar el **SRD 5.1** (licencia Creative Commons). Fuente de datos opcional: API Open5e.
- No reproducir la hoja oficial ni arte de Wizards of the Coast.
- No usar marcas ni imágenes de Riot Games/Arcane.
- Verificar que el nombre "Dicehall" no choque con otro proyecto existente.

## 10. Plan de trabajo

| Fase | Contenido | Estado |
|---|---|---|
| Sesión 1 | Cuentas: GitHub, Vercel, Supabase | Hecha |
| Sesión 2 | Planeación y boceto visual | En curso |
| Sesión 3 | Preparar Codespaces | Pendiente |
| Fase A | Proyecto base, login, estilo | Pendiente |
| Fase B | Hoja de personaje y cálculos | Pendiente |
| Fase C | Dados e historial | Pendiente |
| Fase D | Salas en tiempo real, panel del DM | Pendiente |
| Fase E | Pruebas con amigos y ajustes | Pendiente |

**Después de la versión 1:** creador guiado, guía de reglas, mapas con fichas, bestiario.

## 11. Riesgos y cómo manejarlos

| Riesgo | Respuesta |
|---|---|
| El proyecto crece sin terminar | Respetar la lista de "Fuera por ahora" |
| Proyecto de Supabase pausado | Abrirlo antes de cada sesión |
| Tablet lenta en Codespaces | Cerrar otras apps; usar github.dev para cambios pequeños |
| Tiempo real falla con muchos jugadores | Probar con el grupo real desde temprano |
| Problemas legales de contenido | Solo SRD y diseño propio |

## 12. Pendientes por decidir

- [ ] Confirmar que el nombre Dicehall esté libre
- [ ] Guardar contraseña de Supabase y códigos de recuperación de GitHub
- [ ] Anotar la Project URL de Supabase
- [ ] Revisar el boceto con los amigos y ajustar
- [ ] Definir cuántos jugadores máximos por sala
- [ ] Decidir si el chat tendrá historial permanente
