import type { Ambiente, Categoria, Obra } from '@/dominio/obra'

/** Ambientes que se pueden pedir: las obras `ambos` aparecen en los dos. */
export type FiltroAmbiente = Exclude<Ambiente, 'ambos'>

const AMBIENTES: FiltroAmbiente[] = ['exterior', 'interior']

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

/** Obras de una categoría, en el orden en que se muestran. */
export interface Grupo {
  categoria: Categoria
  obras: Obra[]
}

/** Agrupa las obras en el orden de `categorias`; las categorías sin obras no aparecen. */
export function agruparPorCategoria(categorias: Categoria[], obras: Obra[]): Grupo[] {
  return categorias
    .map((categoria) => ({
      categoria,
      obras: obras.filter((o) => o.categoria.id === categoria.id),
    }))
    .filter((grupo) => grupo.obras.length > 0)
}

/**
 * Ambientes que vale la pena ofrecer para un conjunto de obras: los que tienen alguna y dejan
 * otras afuera. Así ningún filtro lleva a una lista vacía ni a la misma lista.
 */
export function ambientesUtiles(obras: Pick<Obra, 'ambiente'>[]): FiltroAmbiente[] {
  return AMBIENTES.filter((ambiente) => {
    const incluidas = obras.filter((o) => o.ambiente === ambiente || o.ambiente === 'ambos').length
    return incluidas > 0 && incluidas < obras.length
  })
}

/** "1 obra", "12 obras". */
export function textoCantidad(cantidad: number): string {
  return cantidad === 1 ? '1 obra' : `${cantidad} obras`
}
