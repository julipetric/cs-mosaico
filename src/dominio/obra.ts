import { formatearPrecio } from './precio'

export type Estado = 'disponible' | 'por_encargo' | 'vendida'

/** Dónde puede ir una pieza. */
export type Ambiente = 'exterior' | 'interior' | 'ambos'

export interface Categoria {
  id: string
  nombre: string
  slug: string
  descripcion: string | null
  /** Medidas y tiempo de encargo de las obras de la categoría que no definen los propios. */
  medidas: string | null
  tiempoEncargo: string | null
}

export interface Foto {
  id: string
  orden: number
  ancho: number
  alto: number
  url480: string
  url960: string
  url1800: string
  alt: string | null
}

export interface Obra {
  id: string
  slug: string
  titulo: string
  categoria: Categoria
  descripcion: string | null
  medidas: string | null
  tiempoEncargo: string | null
  ambiente: Ambiente | null
  precio: number | null
  estado: Estado
  stock: number | null
  destacada: boolean
  visible: boolean
  creadaEn: Date
  fotos: Foto[]
}

/** Las medidas de la obra o, si no las define, las de su categoría. */
export function medidasDe(o: Pick<Obra, 'medidas' | 'categoria'>): string | null {
  return o.medidas ?? o.categoria.medidas
}

/** El tiempo de encargo de la obra o, si no lo define, el de su categoría. */
export function tiempoEncargoDe(o: Pick<Obra, 'tiempoEncargo' | 'categoria'>): string | null {
  return o.tiempoEncargo ?? o.categoria.tiempoEncargo
}

export function textoAmbiente(a: Ambiente | null): string | null {
  switch (a) {
    case 'exterior':
      return 'Exterior'
    case 'interior':
      return 'Interior'
    case 'ambos':
      return 'Exterior o interior'
    case null:
      return null
  }
}

type ConDatos = Pick<Obra, 'estado' | 'medidas' | 'tiempoEncargo' | 'categoria'>

/** Datos de la obra que no están cargados. De una vendida no falta ninguno: se consulta otra pieza. */
export function datosPendientes(o: ConDatos): { medidas: boolean; tiempo: boolean } {
  return {
    medidas: o.estado !== 'vendida' && medidasDe(o) === null,
    tiempo: o.estado === 'por_encargo' && tiempoEncargoDe(o) === null,
  }
}

/** Invita a preguntar los datos que la ficha no puede mostrar; `null` si no falta ninguno. */
export function textoDatosPendientes(o: ConDatos): string | null {
  const { medidas, tiempo } = datosPendientes(o)
  const faltan = [medidas && 'las medidas', tiempo && 'el tiempo de encargo'].filter(
    (dato) => dato !== false,
  )
  return faltan.length === 0 ? null : `Preguntame por ${faltan.join(' y ')}.`
}

/**
 * Las `cantidad` obras que siguen a `id` en la lista, que se recorre en círculo: así cada obra
 * lleva a otras distintas y, pasando de una a la siguiente, se llega a todas.
 */
export function siguientesEnCirculo<T extends { id: string }>(
  lista: T[],
  id: string,
  cantidad: number,
): T[] {
  const lugar = lista.findIndex((o) => o.id === id)
  return [...lista.slice(lugar + 1), ...lista.slice(0, Math.max(lugar, 0))].slice(0, cantidad)
}

/** Una obra disponible con más de una pieza muestra la cantidad; sin stock cargado cuenta como una. */
export function etiquetaEstado(o: Pick<Obra, 'estado' | 'stock'>): string {
  if (o.estado === 'disponible') {
    return o.stock !== null && o.stock > 1 ? `${o.stock} disponibles` : 'Disponible'
  }
  return o.estado === 'por_encargo' ? 'Por encargo' : 'Vendida'
}

/** Las obras vendidas no muestran precio. Por encargo, el precio es un punto de partida, de ahí el "desde". */
export function textoPrecio(o: Pick<Obra, 'estado' | 'precio'>): string | null {
  if (o.estado === 'vendida') return null
  if (o.precio === null) return 'Precio a consultar'
  if (o.estado === 'por_encargo') return `desde ${formatearPrecio(o.precio)}`
  return formatearPrecio(o.precio)
}

export function textoBoton(estado: Estado): string {
  switch (estado) {
    case 'disponible':
      return 'Consultar por esta obra'
    case 'por_encargo':
      return 'Quiero una así'
    case 'vendida':
      return 'Quiero algo parecido'
  }
}

/** El stock sólo existe mientras la obra está disponible, y ahí vale al menos 1. */
export function normalizarStock(estado: Estado, stock: number | null): number | null {
  if (estado !== 'disponible') return null
  return stock === null ? 1 : Math.max(1, stock)
}

/**
 * Descuenta una pieza. Una obra que ya no está disponible se devuelve igual:
 * repetir la acción sobre una obra vendida no cambia nada.
 */
export function venderUna(o: { estado: Estado; stock: number | null }): {
  estado: Estado
  stock: number | null
} {
  if (o.estado !== 'disponible') return { estado: o.estado, stock: o.stock }
  const restantes = (o.stock ?? 1) - 1
  if (restantes < 1) return { estado: 'vendida', stock: null }
  return { estado: 'disponible', stock: restantes }
}

/**
 * El texto alternativo propio de la foto tiene prioridad; si está vacío se usa título y categoría,
 * con el número de foto cuando la obra tiene varias, para que no se repita en todas.
 */
export function altDeFoto(
  foto: Pick<Foto, 'alt'>,
  obra: Pick<Obra, 'titulo' | 'categoria'>,
  lugar?: { numero: number; total: number },
): string {
  if (foto.alt?.trim()) return foto.alt
  const numero = lugar && lugar.total > 1 ? `, foto ${lugar.numero} de ${lugar.total}` : ''
  return `${obra.titulo}, ${obra.categoria.nombre}${numero}`
}
