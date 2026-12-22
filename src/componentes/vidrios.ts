import type { CSSProperties } from 'react'
import type { Categoria } from '@/dominio/obra'

/** Vidrios que identifican a las categorías, en el orden en que se reparten. */
const VIDRIOS = ['celeste', 'cobalto', 'turquesa', 'hoja', 'rosa', 'coral'] as const

/**
 * Color de una categoría como variables CSS: `--vidrio` para el fondo y `--sobre-vidrio` para el
 * texto que va encima. Depende del lugar que ocupa en `categorias`, la lista del catálogo, así que
 * cada una conserva su color en el inicio, los filtros y las fichas. Con más categorías que
 * vidrios, los colores se repiten desde el primero.
 */
export function vidrioDe(
  categoria: Pick<Categoria, 'id'>,
  categorias: Pick<Categoria, 'id'>[],
): CSSProperties {
  const lugar = Math.max(0, categorias.findIndex((c) => c.id === categoria.id))
  const vidrio = VIDRIOS[lugar % VIDRIOS.length]
  return {
    '--vidrio': `var(--${vidrio})`,
    '--sobre-vidrio': vidrio === 'cobalto' ? 'var(--blanco)' : 'var(--pizarra)',
  } as CSSProperties
}
