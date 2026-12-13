import type { Estado } from '@/dominio/obra'

/** Lo que la lista necesita de cada obra: un objeto simple que puede viajar al navegador. */
export interface ObraDeLista {
  id: string
  titulo: string
  categoria: string
  estado: Estado
  stock: number | null
  precio: number | null
  visible: boolean
  foto: { url: string; alt: string } | null
}

export type FiltroEstado = 'todas' | Estado | 'ocultas'

export const FILTROS: { valor: FiltroEstado; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'disponible', texto: 'Disponibles' },
  { valor: 'por_encargo', texto: 'Por encargo' },
  { valor: 'vendida', texto: 'Vendidas' },
  { valor: 'ocultas', texto: 'Ocultas' },
]

/** Minúsculas, sin acentos y con los espacios unificados: "Corazón" y "corazon" coinciden. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** "Ocultas" mira la visibilidad; los demás filtros miran el estado, esté la obra oculta o no. */
export function filtrarObras(obras: ObraDeLista[], texto: string, filtro: FiltroEstado): ObraDeLista[] {
  const buscado = normalizarTexto(texto)
  return obras.filter((o) => {
    if (filtro === 'ocultas' ? o.visible : filtro !== 'todas' && o.estado !== filtro) return false
    return buscado === '' || normalizarTexto(o.titulo).includes(buscado)
  })
}
