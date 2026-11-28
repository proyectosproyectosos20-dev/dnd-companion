import { useSyncExternalStore } from "react";

const nada = () => () => {};

/** true solo en el navegador, tras montar (evita diferencias con el HTML del servidor). */
export function useMontado() {
  return useSyncExternalStore(nada, () => true, () => false);
}
