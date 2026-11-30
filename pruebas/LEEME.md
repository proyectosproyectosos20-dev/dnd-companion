# Pruebas automáticas de Dicehall

Un robot abre la app en un celular simulado y hace lo mismo que harían tus jugadores. Si algo se rompe, te avisa.

## Cómo ejecutarlas

1. En la terminal del Codespace escribe `npm run pruebas` y pulsa Enter.
2. Espera unos 2 minutos (primero compila la app y la arranca).
3. Al final verás `32 passed` si todo está bien. Si sale `failed`, mira qué prueba falló.

Otras opciones:

- `npm run pruebas:vercel` → prueba la versión publicada en Vercel (la que usan tus amigos).
- `npm run pruebas:informe` → abre un informe con capturas de pantalla de lo que falló.
- La primera vez en un Codespace nuevo, si dice que falta el navegador: `npx playwright install chromium`.

## Qué se prueba

| Archivo | Qué comprueba |
|---|---|
| `01-cuenta-y-personaje` | crear cuenta, crear personaje con el asistente, tirar desde la hoja, que la vida y las condiciones se guarden, error claro con contraseña mala |
| `02-sala` | DM y jugador a la vez: unirse con código, tiradas y chat en vivo, tiradas secretas, iniciativa y turnos |
| `03-modo-rapido` | hoja temporal sin cuenta que se guarda en el dispositivo, fórmulas de dados |
| `05-guia` | la página Cómo jugar y el recorrido guiado de la primera vez en la hoja |
| `06-sellos` | cada raza tiene sello y marco, los 18 archivos se sirven, y la hoja muestra la cabecera con marco y sello, "Lo que se te da bien" y la barra clara |
| `04-seguridad` | que nadie pueda subirse de nivel, ver hojas ajenas, dar XP sin ser DM ni entrar en salas ajenas |
| `07-tutorial` | el progreso del tutorial hecho sin cuenta se suma a la cuenta y pasa a otro dispositivo, y al revés; la bienvenida solo a cuentas nuevas, «Ya sé jugar» = omitido, «Aprender» = en curso, ?siguiente= respetado; la tarjeta de la Senda en Perfil (Continuar y Empezar de cero); cada tema de «Aprende más» existe y mantener pulsado en la hoja lleva a su lección |
| `08-encuentro` | la lógica del combate de práctica contra el orco, con dados trucados: iniciativa, impacto, crítico, 1 natural, esquivar, Agresivo, caer a 0, salvaciones contra muerte y rescate |
| `09-senda` | la Senda de punta a punta: sin cuenta (funciona y guarda en el dispositivo) y con cuenta (completar enciende la piedra y Perfil muestra el porcentaje) |
| `10-combate-y-sin-conexion` | el combate contra el orco jugado en pantalla con dados fijados (caer, salvaciones, clériga, crítico y victoria), la Senda y una lección sin conexión desde la caché, y el crédito del SRD en /aprender y /como-jugar |

Las pruebas crean cuentas `prueba.e2e.…@example.com`. Para borrarlas, ejecuta `supabase/limpiar_pruebas.sql` en Supabase.

**Dados fijados en el combate de práctica:** `npm run pruebas` compila la app con
`NEXT_PUBLIC_DADOS_PRUEBA=1` (ver `playwright.config.ts`), y la prueba pone los dados en
`window.__dadosPrueba`. La app publicada en Vercel se compila sin esa variable (`next.config.ts` la
deja en "0") y ese código no existe en ella. Por eso `npm run pruebas:vercel` se salta esa prueba.
