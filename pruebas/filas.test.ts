import { describe, expect, it } from 'vitest'
import { anchosDeFotos, densidadDeFilas, TRAMOS } from '@/componentes/filas'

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

  it('junta en una fila cuatro obras y el cierre, sin que una crezca más que las otras', () => {
    const obras = [0.9, 1.3, 1, 0.75]
    const densidad = densidadDeFilas(obras, TRAMOS.escritorio, true)
    const anchos = anchosDeFotos(obras, TRAMOS.escritorio, densidad, true)
    // En una sola fila comparten el alto: el ancho de cada una es proporcional a su forma.
    const altos = anchos.map((ancho, i) => ancho / obras[i])
    expect(Math.max(...altos) / Math.min(...altos)).toBeLessThan(1.05)
    expect(Math.max(...altos)).toBeLessThan(0.35)
  })
})

describe('anchosDeFotos', () => {
  it('da la fracción del ancho que ocupa cada foto', () => {
    const anchos = anchosDeFotos(iguales(10), TRAMOS.escritorio, 5)
    expect(anchos).toHaveLength(10)
    for (const ancho of anchos) expect(ancho).toBeCloseTo(0.19, 1)
  })

  it('una foto no pasa el ancho de la grilla', () => {
    expect(anchosDeFotos([2.2], TRAMOS.celular, 2)).toEqual([1])
  })
})
