import type { Ambiente } from '@/dominio/obra'

/** Ambientes que se pueden pedir: las obras `ambos` aparecen en los dos. */
export type FiltroAmbiente = Exclude<Ambiente, 'ambos'>

/** Lee `?ambiente=`; con el parámetro repetido vale el primero y un valor desconocido no filtra. */
export function leerAmbiente(valor: string | string[] | undefined): FiltroAmbiente | undefined {
  const primero = Array.isArray(valor) ? valor[0] : valor
  return primero === 'exterior' || primero === 'interior' ? primero : undefined
}

/** Dirección del catálogo con los filtros elegidos. */
export function rutaDeObras(categoria?: string, ambiente?: FiltroAmbiente): string {
  const consulta = new URLSearchParams()
  if (categoria) consulta.set('categoria', categoria)
  if (ambiente) consulta.set('ambiente', ambiente)
  return consulta.size > 0 ? `/obras?${consulta}` : '/obras'
}
