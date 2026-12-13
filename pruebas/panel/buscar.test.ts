import { describe, expect, it } from 'vitest'
import { filtrarObras, normalizarTexto, type ObraDeLista } from '@/app/panel/buscar'

const obra = (titulo: string, cambios: Partial<ObraDeLista> = {}): ObraDeLista => ({
  id: titulo,
  titulo,
  categoria: 'Lajas',
  estado: 'disponible',
  stock: 1,
  precio: null,
  visible: true,
  foto: null,
  ...cambios,
})

const lista = [
  obra('Virgen de Luján'),
  obra('Cruz del Camino', { estado: 'por_encargo', stock: null }),
  obra('Corazón turquesa', { estado: 'vendida', stock: null }),
  obra('Hogar', { visible: false }),
]

describe('normalizarTexto', () => {
  it('ignora acentos, mayúsculas y espacios de más', () => {
    expect(normalizarTexto('  CORAZÓN   Turquesa ')).toBe('corazon turquesa')
    expect(normalizarTexto('Corazón')).toBe('corazon')
  })
})

describe('filtrarObras', () => {
  it('sin texto ni filtro devuelve todas', () => {
    expect(filtrarObras(lista, '', 'todas')).toHaveLength(4)
  })
  it('busca sin importar acentos ni mayúsculas', () => {
    expect(filtrarObras(lista, 'corazon', 'todas').map((o) => o.titulo)).toEqual(['Corazón turquesa'])
    expect(filtrarObras(lista, 'LUJAN', 'todas').map((o) => o.titulo)).toEqual(['Virgen de Luján'])
  })
  it('filtra por estado', () => {
    expect(filtrarObras(lista, '', 'disponible').map((o) => o.titulo)).toEqual(['Virgen de Luján', 'Hogar'])
    expect(filtrarObras(lista, '', 'por_encargo')).toHaveLength(1)
    expect(filtrarObras(lista, '', 'vendida')).toHaveLength(1)
  })
  it('"ocultas" muestra las que no son visibles, sea cual sea su estado', () => {
    expect(filtrarObras(lista, '', 'ocultas').map((o) => o.titulo)).toEqual(['Hogar'])
  })
  it('combina texto y filtro', () => {
    expect(filtrarObras(lista, 'cruz', 'vendida')).toEqual([])
  })
  it('un texto con caracteres especiales no rompe la búsqueda', () => {
    expect(filtrarObras(lista, '(*[', 'todas')).toEqual([])
  })
})
