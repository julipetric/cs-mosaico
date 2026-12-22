import { describe, expect, it } from 'vitest'
import {
  agruparPorCategoria,
  ambientesUtiles,
  leerAmbiente,
  rutaDeObras,
  textoCantidad,
} from '@/app/(sitio)/obras/filtros'
import type { Categoria, Obra } from '@/dominio/obra'

describe('leerAmbiente', () => {
  it('acepta exterior e interior', () => {
    expect(leerAmbiente('exterior')).toBe('exterior')
    expect(leerAmbiente('interior')).toBe('interior')
  })

  it('ignora cualquier otro valor', () => {
    for (const valor of ['ambos', 'x', '', undefined, [], ['x', 'interior']]) {
      expect(leerAmbiente(valor)).toBeUndefined()
    }
  })

  it('con el parámetro repetido vale el primero', () => {
    expect(leerAmbiente(['interior', 'exterior'])).toBe('interior')
  })
})

describe('rutaDeObras', () => {
  it('sin filtros es la dirección del catálogo', () => {
    expect(rutaDeObras()).toBe('/obras')
  })

  it('lleva cada filtro, solo o combinado', () => {
    expect(rutaDeObras('lajas')).toBe('/obras?categoria=lajas')
    expect(rutaDeObras(undefined, 'interior')).toBe('/obras?ambiente=interior')
    expect(rutaDeObras('lajas', 'exterior')).toBe('/obras?categoria=lajas&ambiente=exterior')
  })

  it('codifica la categoría pedida', () => {
    expect(rutaDeObras('a&ambiente=x')).toBe('/obras?categoria=a%26ambiente%3Dx')
  })
})

function categoria(id: string): Categoria {
  return { id, nombre: id, slug: id, descripcion: null, medidas: null, tiempoEncargo: null }
}

function obraDe(id: string, deCategoria: Categoria): Obra {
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
    fotos: [],
  }
}

describe('agruparPorCategoria', () => {
  it('sigue el orden de las categorías y conserva el de las obras', () => {
    const [lajas, tutores, vacia] = ['lajas', 'tutores', 'vacia'].map(categoria)
    const obras = [obraDe('t1', tutores), obraDe('l1', lajas), obraDe('t2', tutores)]
    const grupos = agruparPorCategoria([lajas, vacia, tutores], obras)
    expect(grupos.map((g) => [g.categoria.id, g.obras.map((o) => o.id)])).toEqual([
      ['lajas', ['l1']],
      ['tutores', ['t1', 't2']],
    ])
  })
})

describe('ambientesUtiles', () => {
  it('ofrece los ambientes que separan las obras', () => {
    expect(ambientesUtiles([{ ambiente: 'exterior' }, { ambiente: 'interior' }])).toEqual([
      'exterior',
      'interior',
    ])
  })

  it('no ofrece un ambiente sin obras ni uno que las incluye a todas', () => {
    expect(ambientesUtiles([{ ambiente: 'interior' }, { ambiente: 'interior' }])).toEqual([])
    expect(ambientesUtiles([{ ambiente: 'ambos' }, { ambiente: 'interior' }])).toEqual(['exterior'])
  })

  it('las obras sin ambiente cargado quedan afuera de los dos', () => {
    expect(ambientesUtiles([{ ambiente: null }, { ambiente: 'exterior' }])).toEqual(['exterior'])
    expect(ambientesUtiles([{ ambiente: null }])).toEqual([])
  })
})

describe('textoCantidad', () => {
  it('concuerda en número', () => {
    expect(textoCantidad(1)).toBe('1 obra')
    expect(textoCantidad(0)).toBe('0 obras')
    expect(textoCantidad(12)).toBe('12 obras')
  })
})
