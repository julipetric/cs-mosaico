import { describe, expect, it } from 'vitest'
import { PrecioInvalido, formatearPrecio, leerPrecio } from '@/dominio/precio'

describe('formatearPrecio', () => {
  it('agrupa miles con punto y antepone el signo con espacio normal', () => {
    expect(formatearPrecio(45000)).toBe('$ 45.000')
    expect(formatearPrecio(1000)).toBe('$ 1.000')
    expect(formatearPrecio(1500000)).toBe('$ 1.500.000')
  })

  it('usa un espacio normal, no el separador de no ruptura de Intl', () => {
    expect(formatearPrecio(45000).charCodeAt(1)).toBe(32)
  })
})

describe('leerPrecio', () => {
  it('rechaza montos que no entran en la columna entera', () => {
    expect(leerPrecio('999.999.999')).toBe(999999999)
    expect(() => leerPrecio('1.000.000.000')).toThrow(PrecioInvalido)
  })

  it('acepta el número pelado, con puntos de miles y con el signo de pesos', () => {
    for (const texto of ['45000', '45.000', '$ 45.000', ' $45.000 ']) {
      expect(leerPrecio(texto)).toBe(45000)
    }
  })

  it('devuelve null cuando el campo está vacío', () => {
    expect(leerPrecio('')).toBeNull()
    expect(leerPrecio('   ')).toBeNull()
  })

  it('rechaza valores que no son pesos enteros positivos', () => {
    for (const texto of ['-5', '0', 'mucho', '45,50', '4.5']) {
      expect(() => leerPrecio(texto)).toThrow(PrecioInvalido)
    }
  })
})

describe('leerPrecio con texto sin dígitos', () => {
  it('rechaza un "$" solo y cualquier texto sin números', () => {
    for (const texto of ['$', ' $ ', '$$', '$ pesos', '.', '...']) {
      expect(() => leerPrecio(texto)).toThrow(PrecioInvalido)
    }
  })
})
