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

/**
 * Aviso de las obras que un filtro de ambiente deja afuera porque no tienen ese dato: no se sabe
 * si van, y quien busca tiene que saber que existen. Sigue al resumen, que nombra el ambiente.
 * `null` si no hay ninguna.
 */
export function textoSinConfirmar(cantidad: number): string | null {
  return cantidad === 0 ? null : `De ${cantidad} más todavía no lo confirmé.`
}

/** Por qué una categoría muestra todas sus obras aunque se haya pedido un ambiente. */
export function textoSinAmbiente(haySinConfirmar: boolean, ambiente: FiltroAmbiente): string {
  return haySinConfirmar
    ? `Todavía no confirmé cuáles van en ${ambiente}.`
    : `Por ahora, ninguna obra para ${ambiente}.`
}

/**
 * Cómo se consiguen las obras de la lista, con cuántas son la excepción; `null` si ninguna es por
 * encargo. La frase no lleva género porque puede seguir al nombre de cualquier categoría.
 */
export function textoModalidad(obras: Pick<Obra, 'estado'>[]): string | null {
  const cuantas = (estado: Obra['estado']) => obras.filter((o) => o.estado === estado).length
  if (cuantas('por_encargo') === 0) return null
  const disponibles = cuantas('disponible')
  const vendidas = cuantas('vendida')
  const excepciones = [
    disponibles > 0 && `${disponibles} ya ${disponibles === 1 ? 'está' : 'están'} para llevar`,
    vendidas > 0 && `${vendidas} ya se ${vendidas === 1 ? 'vendió' : 'vendieron'}`,
  ].filter((e) => e !== false)
  const modo = obras.length === 1 ? 'Se hace por encargo' : 'Se hacen por encargo'
  return excepciones.length > 0 ? `${modo}; ${excepciones.join(' y ')}.` : `${modo}.`
}

/**
 * Resumen de la lista: cuántas obras son, de qué categoría si hay una elegida, para qué ambiente
 * si se filtró, y cómo se consiguen.
 */
export function textoResumen(
  obras: Pick<Obra, 'estado'>[],
  { categoria, ambiente }: { categoria?: string; ambiente?: FiltroAmbiente } = {},
): string {
  const cantidad =
    categoria && obras.length !== 1
      ? `${obras.length} ${categoria.toLowerCase()}`
      : textoCantidad(obras.length)
  const lista = ambiente ? `${cantidad} para ${ambiente}` : cantidad
  if (ambiente && obras.length > 0 && obras.every((o) => o.estado === 'por_encargo')) {
    return `${lista}, por encargo.`
  }
  const modalidad = textoModalidad(obras)
  return modalidad ? `${lista}. ${modalidad}` : `${lista}.`
}
