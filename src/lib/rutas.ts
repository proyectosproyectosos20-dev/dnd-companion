/** Ruta interna segura a la que volver tras entrar (nunca a otra web). */
export function destinoSeguro(s: string | null) {
  return s && s.startsWith("/") && !s.startsWith("//") ? s : "/personajes";
}

/** URL de vuelta tras Google o el enlace del correo, conservando el destino. */
export function urlCallback(destino: string) {
  return `${window.location.origin}/auth/callback?siguiente=${encodeURIComponent(destino)}`;
}
