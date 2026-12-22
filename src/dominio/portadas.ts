import type { Categoria, Foto, Obra } from './obra'

/** Categoría con la foto que la representa en el inicio. */
export interface PortadaDeCategoria {
  categoria: Categoria
  foto: Foto
}

/**
 * Elige la foto de cada categoría, en el orden de `categorias`. Vale la primera obra de la
 * categoría que no esté en `yaMostradas`, para que el inicio no repita fotos; si todas lo están,
 * la primera. Una categoría sin obras con foto queda afuera.
 */
export function portadasDeCategorias(
  categorias: Categoria[],
  obras: Obra[],
  yaMostradas: Pick<Obra, 'id'>[] = [],
): PortadaDeCategoria[] {
  const mostradas = new Set(yaMostradas.map((o) => o.id))
  return categorias.flatMap((categoria) => {
    const propias = obras.filter((o) => o.categoria.id === categoria.id && o.fotos.length > 0)
    const elegida = propias.find((o) => !mostradas.has(o.id)) ?? propias[0]
    return elegida ? [{ categoria, foto: elegida.fotos[0] }] : []
  })
}
