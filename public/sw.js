// Service worker de Dicehall: guarda la app en el dispositivo para que abra sin internet.
// Las peticiones a Supabase (otro dominio) nunca pasan por aquí: siempre van a la red.
//
// Estrategias:
// - Páginas (navegación): primero la red; si no hay, la copia guardada; si no, /sin-conexion.
// - Archivos de /_next/static (con huella en el nombre, nunca cambian): primero la copia guardada.
// - Iconos, fuentes y demás archivos propios: copia guardada al instante y se actualiza por detrás.
//
// Al cambiar algo importante de este archivo, sube VERSION para limpiar las copias viejas.

const VERSION = "v7";
const CACHE = `dicehall-${VERSION}`;
const SIN_CONEXION = "/sin-conexion";
// Sellos de raza (src/lib/razas/sellos.ts): se guardan desde el principio para usarlos sin conexión.
const SELLOS = ["enano.png", "elfo.png", "mediano.png", "humano.svg", "draconato.png", "gnomo.png", "semielfo.png", "semiorco.png", "tiefling.png"].map((a) => `/razas/${a}`);
// Marcos de retrato por raza (mismos nombres que los sellos, con "marco-" delante).
const MARCOS = ["enano", "elfo", "mediano", "humano", "draconato", "gnomo", "semielfo", "semiorco", "tiefling"].map((a) => `/razas/marcos/marco-${a}.png`);
const PRECARGA = [SIN_CONEXION, "/", "/rapido", "/rapido/hoja", "/rapido/nuevo", "/como-jugar", "/aprender", "/manifest.webmanifest", "/iconos/icono-192.png", "/iconos/icono-512.png", ...SELLOS, ...MARCOS];

// Guarda una página y también los archivos /_next/static que necesita para verse bien.
async function guardarConRecursos(cache, url) {
  const resp = await fetch(url, { cache: "reload" });
  if (!resp.ok) return;
  await cache.put(url, resp.clone());
  if (!(resp.headers.get("content-type") || "").includes("text/html")) return;
  const html = await resp.text();
  const recursos = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
  await Promise.all(recursos.map((r) => cache.add(r).catch(() => {})));
}

// La Senda del Aventurero: las lecciones se sacan de los enlaces del mapa (/aprender),
// así las nuevas se guardan solas sin tocar este archivo.
async function guardarLecciones(cache) {
  const resp = await cache.match("/aprender");
  if (!resp) return;
  const html = await resp.text();
  const lecciones = [...new Set(html.match(/\/aprender\/[a-z0-9-]+/g) || [])];
  await Promise.all(lecciones.map((u) => guardarConRecursos(cache, u).catch(() => {})));
}

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(PRECARGA.map((u) => guardarConRecursos(cache, u).catch(() => {})))
        .then(() => guardarLecciones(cache).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n.startsWith("dicehall-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

async function primeroRed(peticion) {
  const cache = await caches.open(CACHE);
  try {
    const resp = await fetch(peticion);
    if (resp.ok) cache.put(peticion, resp.clone());
    return resp;
  } catch {
    return (await cache.match(peticion, { ignoreSearch: true })) || (await cache.match(SIN_CONEXION)) || Response.error();
  }
}

async function primeroCache(peticion) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(peticion);
  if (guardada) return guardada;
  const resp = await fetch(peticion);
  if (resp.ok) cache.put(peticion, resp.clone());
  return resp;
}

async function guardadaYActualizar(peticion) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(peticion);
  const red = fetch(peticion)
    .then((resp) => { if (resp.ok) cache.put(peticion, resp.clone()); return resp; })
    .catch(() => guardada || Response.error());
  return guardada || red;
}

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  if (peticion.method !== "GET") return;
  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return; // Supabase y otros dominios: directo a la red
  if (url.pathname === "/sw.js") return;
  // Datos de navegación interna de Next.js (RSC): si fallan, Next.js recarga la página completa.
  if (peticion.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (peticion.mode === "navigate") {
    evento.respondWith(primeroRed(peticion));
  } else if (url.pathname.startsWith("/_next/static/")) {
    evento.respondWith(primeroCache(peticion));
  } else if (/\.(png|svg|ico|webmanifest|woff2?|css|js)$/.test(url.pathname) || url.pathname === "/manifest.webmanifest") {
    evento.respondWith(guardadaYActualizar(peticion));
  }
});
