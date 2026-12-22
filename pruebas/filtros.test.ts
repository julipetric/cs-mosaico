import { describe, expect, it } from 'vitest'
import {
  agruparPorCategoria,
  ambientesUtiles,
  leerAmbiente,
  rutaDeObras,
  textoCantidad,
  textoFiltradas,
  textoModalidad,
  textoResumen,
  textoSinConfirmar,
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

describe('agruparPorCategoria con una categoría elegida', () => {
  it('la mantiene aunque no tenga obras', () => {
    const [lajas, tutores] = ['lajas', 'tutores'].map(categoria)
    const grupos = agruparPorCategoria([lajas, tutores], [obraDe('t1', tutores)], lajas)
    expect(grupos.map((g) => [g.categoria.id, g.obras.length])).toEqual([
      ['lajas', 0],
      ['tutores', 1],
    ])
  })
})

describe('textoFiltradas', () => {
  it('aclara que son las confirmadas cuando hay otras sin el dato', () => {
    expect(textoFiltradas(10, 'exterior', true)).toBe('10 obras confirmadas para exterior')
    expect(textoFiltradas(1, 'interior', true)).toBe('1 obra confirmada para interior')
    expect(textoFiltradas(3, 'interior', false)).toBe('3 obras para interior')
  })
})

describe('textoSinConfirmar', () => {
  it('cuenta las obras que el filtro no puede ubicar', () => {
    expect(textoSinConfirmar(0, 'exterior')).toBeNull()
    expect(textoSinConfirmar(1, 'interior')).toBe(
      'De otra obra todavía no confirmé si va en interior.',
    )
    expect(textoSinConfirmar(52, 'exterior')).toBe(
      'De otras 52 obras todavía no confirmé si van en exterior.',
    )
  })
})

describe('textoModalidad', () => {
  const de = (...estados: Obra['estado'][]) => textoModalidad(estados.map((estado) => ({ estado })))

  it('dice que se hacen por encargo y que las excepciones están marcadas', () => {
    expect(de('por_encargo')).toBe('Se hace por encargo.')
    expect(de('por_encargo', 'por_encargo')).toBe('Todas se hacen por encargo.')
    expect(de('por_encargo', 'vendida')).toBe('Se hacen por encargo. Las vendidas están marcadas.')
    expect(de('por_encargo', 'vendida', 'disponible')).toBe(
      'Se hacen por encargo. Las disponibles y las vendidas están marcadas.',
    )
  })

  it('no dice nada si ninguna es por encargo', () => {
    expect(de('disponible', 'vendida')).toBeNull()
    expect(de()).toBeNull()
  })
})

describe('textoResumen', () => {
  const porEncargo = [{ estado: 'por_encargo' as const }, { estado: 'por_encargo' as const }]

  it('sin filtro dice cómo se consiguen', () => {
    expect(textoResumen(porEncargo, undefined, false)).toBe('Todas se hacen por encargo.')
  })

  it('con un ambiente suma cuántas son', () => {
    expect(textoResumen(porEncargo, 'exterior', true)).toBe(
      '2 obras confirmadas para exterior. Todas se hacen por encargo.',
    )
  })

  it('sin obras por encargo dice sólo cuántas hay', () => {
    expect(textoResumen([{ estado: 'disponible' }], undefined, false)).toBe('1 obra.')
    expect(textoResumen([], 'interior', true)).toBe('0 obras confirmadas para interior.')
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

  it('no ofrece ninguno mientras a la mayoría le falta el dato', () => {
    const sinDato = [{ ambiente: null }, { ambiente: null }]
    expect(ambientesUtiles([...sinDato, { ambiente: 'exterior' }])).toEqual([])
    expect(
      ambientesUtiles([...sinDato, { ambiente: 'exterior' }, { ambiente: 'interior' }]),
    ).toEqual(['exterior', 'interior'])
  })
})

describe('textoCantidad', () => {
  it('concuerda en número', () => {
    expect(textoCantidad(1)).toBe('1 obra')
    expect(textoCantidad(0)).toBe('0 obras')
    expect(textoCantidad(12)).toBe('12 obras')
  })
})
