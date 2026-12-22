import { describe, expect, it } from 'vitest'
import { densidadDeFilas, TRAMOS } from '@/componentes/filas'

const iguales = (cantidad: number, proporcion = 0.75) => Array<number>(cantidad).fill(proporcion)

describe('densidadDeFilas', () => {
  it('conserva la densidad preferida cuando las filas salen completas', () => {
    expect(densidadDeFilas(iguales(10), TRAMOS.escritorio)).toBe(5)
    expect(densidadDeFilas(iguales(4), TRAMOS.celular)).toBe(2)
  })

  it('evita que la última fila quede con una sola obra', () => {
    // Once fotos de a cinco dejan una suelta; de a cuatro, la última fila lleva tres.
    expect(densidadDeFilas(iguales(11), TRAMOS.escritorio)).not.toBe(5)
  })

  it('evita que la pieza de cierre quede sola', () => {
    expect(densidadDeFilas(iguales(5), TRAMOS.escritorio, true)).not.toBe(5)
  })

  it('en el celular junta de a dos las fotos casi cuadradas', () => {
    expect(densidadDeFilas(iguales(4, 0.85), TRAMOS.celular)).toBe(2.3)
  })

  it('sin obras usa la densidad preferida', () => {
    expect(densidadDeFilas([], TRAMOS.celular)).toBe(2)
  })
})
