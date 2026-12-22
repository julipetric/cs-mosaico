import { describe, expect, it } from 'vitest'
import type { Categoria, Foto, Obra } from '@/dominio/obra'
import { portadasDeCategorias } from '@/dominio/portadas'

function categoria(id: string): Categoria {
  return { id, nombre: id, slug: id, descripcion: null, medidas: null, tiempoEncargo: null }
}

function foto(id: string): Foto {
  return { id, orden: 0, ancho: 3, alto: 4, url480: '', url960: '', url1800: '', alt: null }
}

function obra(id: string, deCategoria: Categoria, fotos: Foto[] = [foto(`foto-${id}`)]): Obra {
  return {
    id,
    slug: id,
    titulo: id,
    categoria: deCategoria,
    descripcion: null,
    medidas: null,
    tiempoEncargo: null,
    ambiente: null,
    precio: null,
    estado: 'por_encargo',
    stock: null,
    destacada: false,
    visible: true,
    creadaEn: new Date('2026-01-01T00:00:00Z'),
    fotos,
  }
}

const lajas = categoria('lajas')
const tutores = categoria('tutores')

describe('portadasDeCategorias', () => {
  it('usa la primera obra de cada categoría y respeta el orden de las categorías', () => {
    const obras = [obra('t1', tutores), obra('l1', lajas), obra('l2', lajas)]
    const portadas = portadasDeCategorias([lajas, tutores], obras)
    expect(portadas.map((p) => [p.categoria.id, p.foto.id])).toEqual([
      ['lajas', 'foto-l1'],
      ['tutores', 'foto-t1'],
    ])
  })

  it('evita las obras que ya se muestran', () => {
    const obras = [obra('l1', lajas), obra('l2', lajas)]
    const [portada] = portadasDeCategorias([lajas], obras, [{ id: 'l1' }])
    expect(portada.foto.id).toBe('foto-l2')
  })

  it('repite una obra ya mostrada si la categoría no tiene otra', () => {
    const [portada] = portadasDeCategorias([lajas], [obra('l1', lajas)], [{ id: 'l1' }])
    expect(portada.foto.id).toBe('foto-l1')
  })

  it('deja afuera las categorías sin fotos', () => {
    expect(portadasDeCategorias([lajas, tutores], [obra('l1', lajas, [])])).toEqual([])
  })
})
