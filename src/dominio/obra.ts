import { formatearPrecio } from './precio'

export type Estado = 'disponible' | 'por_encargo' | 'vendida'

export interface Categoria {
  id: string
  nombre: string
  slug: string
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
  precio: number | null
  estado: Estado
  stock: number | null
  destacada: boolean
  visible: boolean
  creadaEn: Date
  fotos: Foto[]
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
  if (o.precio === null) return 'Consultar precio'
  if (o.estado === 'por_encargo') return `desde ${formatearPrecio(o.precio)}`
  return formatearPrecio(o.precio)
}

export function textoBoton(estado: Estado): string {
  switch (estado) {
    case 'disponible':
      return 'Consultar por esta obra'
    case 'por_encargo':
      return 'Encargar una así'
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

/** El texto alternativo propio de la foto tiene prioridad; si está vacío se usa título y categoría. */
export function altDeFoto(
  foto: Pick<Foto, 'alt'>,
  obra: Pick<Obra, 'titulo' | 'categoria'>,
): string {
  return foto.alt?.trim() ? foto.alt : `${obra.titulo}, ${obra.categoria.nombre}`
}
