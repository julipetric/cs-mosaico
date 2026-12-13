import type { BeforeSendEvent } from '@vercel/analytics'

/**
 * Filtro de Vercel Analytics: el panel es de uso privado y no se mide. Descarta cualquier
 * evento cuya ruta sea `/panel` o cuelgue de él, aunque la dirección traiga letras codificadas.
 */
export function descartarPanel<E extends BeforeSendEvent>(evento: E): E | null {
  return esRutaDelPanel(evento.url) ? null : evento
}

function esRutaDelPanel(url: string): boolean {
  let ruta: string
  try {
    ruta = decodeURIComponent(new URL(url, 'http://sitio.local').pathname)
  } catch {
    return false
  }
  return ruta === '/panel' || ruta.startsWith('/panel/')
}
