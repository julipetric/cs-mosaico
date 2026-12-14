import { describe, expect, it } from 'vitest'
import {
  altDeFoto,
  etiquetaEstado,
  medidasDe,
  normalizarStock,
  textoAmbiente,
  textoBoton,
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
    expect(textoPrecio({ estado: 'por_encargo', precio: null })).toBe('Consultar precio')
    expect(textoPrecio({ estado: 'disponible', precio: null })).toBe('Consultar precio')
  })

  it('no muestra precio en obras vendidas', () => {
    expect(textoPrecio({ estado: 'vendida', precio: 45000 })).toBeNull()
  })
})

describe('textoBoton', () => {
  it('cambia el llamado a la acción según el estado', () => {
    expect(textoBoton('disponible')).toBe('Consultar por esta obra')
    expect(textoBoton('por_encargo')).toBe('Encargar una así')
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
    expect(textoAmbiente('exterior')).toBe('Para exterior')
    expect(textoAmbiente('interior')).toBe('Para interior')
    expect(textoAmbiente('ambos')).toBe('Para exterior o interior')
  })

  it('sin definir no dice nada', () => {
    expect(textoAmbiente(null)).toBeNull()
  })
})

describe('altDeFoto', () => {
  const obra = { titulo: 'Hogar', categoria }

  it('combina título y categoría cuando la foto no tiene texto propio', () => {
    expect(altDeFoto({ alt: null }, obra)).toBe('Hogar, Lajas')
    expect(altDeFoto({ alt: '  ' }, obra)).toBe('Hogar, Lajas')
  })

  it('usa el texto propio de la foto cuando existe', () => {
    expect(altDeFoto({ alt: 'Detalle del borde' }, obra)).toBe('Detalle del borde')
  })
})
