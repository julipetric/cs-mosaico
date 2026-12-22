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

/** Ancla de la sección de una categoría en el catálogo. */
export function idDeSeccion(categoria: Pick<Categoria, 'slug'>): string {
  return `seccion-${categoria.slug}`
}

/** Obras de una categoría, en el orden en que se muestran. */
export interface Grupo {
  categoria: Categoria
  obras: Obra[]
}

/**
 * Agrupa las obras en el orden de `categorias`. Las categorías sin obras no aparecen, salvo la
 * `elegida`: el filtro que se está usando tiene que verse aunque no encuentre nada.
 */
export function agruparPorCategoria(
  categorias: Categoria[],
  obras: Obra[],
  elegida?: Categoria,
): Grupo[] {
  return categorias
    .map((categoria) => ({
      categoria,
      obras: obras.filter((o) => o.categoria.id === categoria.id),
    }))
    .filter((grupo) => grupo.obras.length > 0 || grupo.categoria.id === elegida?.id)
}

/**
 * Ambientes que vale la pena ofrecer para un conjunto de obras: los que tienen alguna y dejan
 * otras afuera. Así ningún filtro lleva a una lista vacía ni a la misma lista. Se ofrecen recién
 * cuando la mitad de las obras tiene el dato cargado: con menos, el filtro escondería más obras
 * que sirven de las que encuentra.
 */
export function ambientesUtiles(obras: Pick<Obra, 'ambiente'>[]): FiltroAmbiente[] {
  const conDato = obras.filter((o) => o.ambiente !== null).length
  if (conDato * 2 < obras.length) return []
  return AMBIENTES.filter((ambiente) => {
    const incluidas = obras.filter((o) => o.ambiente === ambiente || o.ambiente === 'ambos').length
    return incluidas > 0 && incluidas < obras.length
  })
}

/** "1 obra", "12 obras". */
export function textoCantidad(cantidad: number): string {
  return cantidad === 1 ? '1 obra' : `${cantidad} obras`
}

/** Cuántas obras pasan el filtro. Si hay otras sin el dato, las que pasan son las confirmadas. */
export function textoFiltradas(
  cantidad: number,
  ambiente: FiltroAmbiente,
  haySinConfirmar: boolean,
): string {
  const confirmadas = cantidad === 1 ? ' confirmada' : ' confirmadas'
  return `${textoCantidad(cantidad)}${haySinConfirmar ? confirmadas : ''} para ${ambiente}`
}

/**
 * Aviso de las obras que un filtro de ambiente deja afuera porque no tienen ese dato: no se sabe
 * si van, y quien busca tiene que saber que existen. `null` si no hay ninguna.
 */
export function textoSinConfirmar(cantidad: number, ambiente: FiltroAmbiente): string | null {
  if (cantidad === 0) return null
  return cantidad === 1
    ? `De otra obra todavía no confirmé si va en ${ambiente}.`
    : `De otras ${cantidad} obras todavía no confirmé si van en ${ambiente}.`
}

/**
 * Cómo se consiguen las obras de la lista; `null` si ninguna es por encargo. Casi todas lo son: se
 * dice una vez y las tarjetas marcan sólo las que son la excepción.
 */
export function textoModalidad(obras: Pick<Obra, 'estado'>[]): string | null {
  const hay = (estado: Obra['estado']) => obras.some((o) => o.estado === estado)
  if (!hay('por_encargo')) return null
  const marcadas = [
    hay('disponible') && 'las disponibles',
    hay('vendida') && 'las vendidas',
  ].filter((e) => e !== false)
  if (marcadas.length > 0) {
    const frase = marcadas.join(' y ')
    return `Se hacen por encargo. ${frase[0].toUpperCase()}${frase.slice(1)} están marcadas.`
  }
  return obras.length === 1 ? 'Se hace por encargo.' : 'Todas se hacen por encargo.'
}

/** Resumen de la lista: cuántas pasan el filtro de ambiente, si hay uno, y cómo se consiguen. */
export function textoResumen(
  obras: Pick<Obra, 'estado'>[],
  ambiente: FiltroAmbiente | undefined,
  haySinConfirmar: boolean,
): string {
  const modalidad = textoModalidad(obras)
  const cantidad = ambiente
    ? `${textoFiltradas(obras.length, ambiente, haySinConfirmar)}.`
    : `${textoCantidad(obras.length)}.`
  if (!modalidad) return cantidad
  return ambiente ? `${cantidad} ${modalidad}` : modalidad
}
