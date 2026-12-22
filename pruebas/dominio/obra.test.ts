import { describe, expect, it } from 'vitest'
import {
  altDeFoto,
  etiquetaEstado,
  medidasDe,
  normalizarStock,
  textoAmbiente,
  siguientesEnCirculo,
  textoBoton,
  textoDatosPendientes,
  tiempoEncargoDe,
  textoPrecio,
  venderUna,
} from '@/dominio/obra'

describe('etiquetaEstado', () => {
  it('muestra Disponible cuando queda una sola pieza o no hay stock cargado', () => {
    expect(etiquetaEstado({ estado: 'disponible', stock: 1 })).toBe('Disponible')
    expect(etiquetaEstado({ estado: 'disponible', stock: null })).toBe('Disponible')
  })

  it('cuenta las piezas disponibles cuando son más de una', () => {
    expect(etiquetaEstado({ estado: 'disponible', stock: 3 })).toBe('3 disponibles')
  })

  it('usa la etiqueta fija de los demás estados', () => {
    expect(etiquetaEstado({ estado: 'por_encargo', stock: null })).toBe('Por encargo')
    expect(etiquetaEstado({ estado: 'vendida', stock: null })).toBe('Vendida')
  })
})

describe('textoPrecio', () => {
  it('muestra el precio tal cual en obras disponibles', () => {
    expect(textoPrecio({ estado: 'disponible', precio: 45000 })).toBe('$ 45.000')
  })

  it('antepone "desde" a los precios de obras por encargo', () => {
    expect(textoPrecio({ estado: 'por_encargo', precio: 45000 })).toBe('desde $ 45.000')
  })

  it('invita a consultar cuando no hay precio cargado', () => {
    expect(textoPrecio({ estado: 'por_encargo', precio: null })).toBe('Precio a consultar')
    expect(textoPrecio({ estado: 'disponible', precio: null })).toBe('Precio a consultar')
  })

  it('no muestra precio en obras vendidas', () => {
    expect(textoPrecio({ estado: 'vendida', precio: 45000 })).toBeNull()
  })
})

describe('textoBoton', () => {
  it('cambia el llamado a la acción según el estado', () => {
    expect(textoBoton('disponible')).toBe('Consultar por esta obra')
    expect(textoBoton('por_encargo')).toBe('Quiero una así')
    expect(textoBoton('vendida')).toBe('Quiero algo parecido')
  })
})

describe('normalizarStock', () => {
  it('arranca en 1 al pasar a disponible sin stock', () => {
    expect(normalizarStock('disponible', null)).toBe(1)
  })

  it('nunca baja de 1 mientras la obra está disponible', () => {
    expect(normalizarStock('disponible', 0)).toBe(1)
    expect(normalizarStock('disponible', 4)).toBe(4)
  })

  it('descarta el stock en los demás estados', () => {
    expect(normalizarStock('vendida', 4)).toBeNull()
    expect(normalizarStock('por_encargo', 2)).toBeNull()
  })
})

describe('venderUna', () => {
  it('resta 1 mientras queden piezas', () => {
    expect(venderUna({ estado: 'disponible', stock: 2 })).toEqual({ estado: 'disponible', stock: 1 })
  })

  it('pasa a vendida al vender la última pieza', () => {
    expect(venderUna({ estado: 'disponible', stock: 1 })).toEqual({ estado: 'vendida', stock: null })
  })

  it('no cambia una obra que ya está vendida, así un doble toque no falla', () => {
    const vendida = venderUna({ estado: 'disponible', stock: 1 })
    expect(venderUna(vendida)).toEqual({ estado: 'vendida', stock: null })
  })
})

const categoria = {
  id: 'c1',
  nombre: 'Lajas',
  slug: 'lajas',
  descripcion: null,
  medidas: '12 × 15 cm',
  tiempoEncargo: '5 días',
}
const sinDetalles = { ...categoria, medidas: null, tiempoEncargo: null }

describe('medidasDe', () => {
  it('las medidas de la obra ganan a las de la categoría', () => {
    expect(medidasDe({ medidas: '30 cm', categoria })).toBe('30 cm')
  })

  it('sin medidas propias usa las de la categoría', () => {
    expect(medidasDe({ medidas: null, categoria })).toBe('12 × 15 cm')
  })

  it('sin ninguna es null', () => {
    expect(medidasDe({ medidas: null, categoria: sinDetalles })).toBeNull()
  })
})

describe('tiempoEncargoDe', () => {
  it('el tiempo de la obra gana al de la categoría', () => {
    expect(tiempoEncargoDe({ tiempoEncargo: '10 días', categoria })).toBe('10 días')
  })

  it('sin tiempo propio usa el de la categoría', () => {
    expect(tiempoEncargoDe({ tiempoEncargo: null, categoria })).toBe('5 días')
  })

  it('sin ninguno es null', () => {
    expect(tiempoEncargoDe({ tiempoEncargo: null, categoria: sinDetalles })).toBeNull()
  })
})

describe('textoAmbiente', () => {
  it('dice dónde puede ir la pieza', () => {
    expect(textoAmbiente('exterior')).toBe('Exterior')
    expect(textoAmbiente('interior')).toBe('Interior')
    expect(textoAmbiente('ambos')).toBe('Exterior o interior')
  })

  it('sin definir no dice nada', () => {
    expect(textoAmbiente(null)).toBeNull()
  })
})

describe('textoDatosPendientes', () => {
  const vacia = {
    estado: 'por_encargo' as const,
    medidas: null,
    tiempoEncargo: null,
    categoria: sinDetalles,
  }

  it('nombra cada dato que falta', () => {
    expect(textoDatosPendientes(vacia)).toBe(
      'Preguntame por las medidas y el tiempo de encargo.',
    )
    expect(textoDatosPendientes({ ...vacia, tiempoEncargo: '5 días' })).toBe(
      'Preguntame por las medidas.',
    )
  })

  it('el tiempo de encargo sólo cuenta en las obras por encargo', () => {
    expect(textoDatosPendientes({ ...vacia, estado: 'disponible' })).toBe(
      'Preguntame por las medidas.',
    )
  })

  it('no dice nada si no falta ninguno o si la obra se vendió', () => {
    expect(
      textoDatosPendientes({ ...vacia, medidas: '10 cm', tiempoEncargo: '5 días' }),
    ).toBeNull()
    expect(textoDatosPendientes({ ...vacia, estado: 'vendida' })).toBeNull()
  })
})

describe('siguientesEnCirculo', () => {
  const lista = ['a', 'b', 'c', 'd'].map((id) => ({ id }))
  const ids = (id: string, cantidad: number) =>
    siguientesEnCirculo(lista, id, cantidad).map((o) => o.id)

  it('sigue desde la obra y da la vuelta al llegar al final', () => {
    expect(ids('a', 2)).toEqual(['b', 'c'])
    expect(ids('c', 3)).toEqual(['d', 'a', 'b'])
  })

  it('nunca incluye la obra misma ni repite', () => {
    expect(ids('b', 10)).toEqual(['c', 'd', 'a'])
    expect(siguientesEnCirculo([{ id: 'a' }], 'a', 4)).toEqual([])
  })

  it('con una obra que no está en la lista empieza por el principio', () => {
    expect(ids('x', 2)).toEqual(['a', 'b'])
  })
})

describe('altDeFoto', () => {
  const obra = { titulo: 'Hogar', categoria }

  it('combina título y categoría cuando la foto no tiene texto propio', () => {
    expect(altDeFoto({ alt: null }, obra)).toBe('Hogar, Lajas')
    expect(altDeFoto({ alt: '  ' }, obra)).toBe('Hogar, Lajas')
  })

  it('con varias fotos agrega cuál es', () => {
    expect(altDeFoto({ alt: null }, obra, { numero: 2, total: 3 })).toBe('Hogar, Lajas, foto 2 de 3')
    expect(altDeFoto({ alt: null }, obra, { numero: 1, total: 1 })).toBe('Hogar, Lajas')
    expect(altDeFoto({ alt: 'Detalle' }, obra, { numero: 2, total: 3 })).toBe('Detalle')
  })

  it('usa el texto propio de la foto cuando existe', () => {
    expect(altDeFoto({ alt: 'Detalle del borde' }, obra)).toBe('Detalle del borde')
  })
})
