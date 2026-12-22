import { describe, expect, it } from 'vitest'
import { armarMosaico, armarRueda, repartirEnFilas, type Pieza } from '@/componentes/mosaico'

/** Vértices de la pieza en porcentajes del contenedor. */
function vertices(p: Pieza): [number, number][] {
  const pares = [...p.corte.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)]
  return pares.map(([, x, y]) => [
    p.izquierda + (Number(x) / 100) * p.ancho,
    p.arriba + (Number(y) / 100) * p.alto,
  ])
}

function area(puntos: [number, number][]): number {
  return Math.abs(
    puntos.reduce((suma, [x, y], i) => {
      const [x2, y2] = puntos[(i + 1) % puntos.length]
      return suma + (x * y2 - x2 * y) / 2
    }, 0),
  )
}

describe('repartirEnFilas', () => {
  it('no deja una pieza sola en la última fila si puede repartir', () => {
    expect(repartirEnFilas(6, 3)).toEqual([3, 3])
    expect(repartirEnFilas(7, 3)).toEqual([3, 2, 2])
    expect(repartirEnFilas(4, 3)).toEqual([2, 2])
  })

  it('sin piezas no hay filas', () => {
    expect(repartirEnFilas(0, 3)).toEqual([])
  })
})

describe('armarMosaico', () => {
  it.each([1, 2, 3, 5, 6, 7, 8, 11])('%i piezas cubren el rectángulo sin huecos', (total) => {
    for (const columnas of [2, 3]) {
      const piezas = armarMosaico(total, columnas)
      expect(piezas).toHaveLength(total)
      const cubierta = piezas.reduce((suma, p) => suma + area(vertices(p)), 0)
      expect(cubierta).toBeGreaterThan(9990)
      expect(cubierta).toBeLessThan(10010)
    }
  })

  it('ninguna pieza sale del contenedor', () => {
    for (const p of armarMosaico(8, 3)) {
      expect(p.izquierda).toBeGreaterThanOrEqual(0)
      expect(p.arriba).toBeGreaterThanOrEqual(0)
      expect(p.izquierda + p.ancho).toBeLessThanOrEqual(100.02)
      expect(p.arriba + p.alto).toBeLessThanOrEqual(100.02)
    }
  })

  it('da siempre el mismo dibujo', () => {
    expect(armarMosaico(6, 3)).toEqual(armarMosaico(6, 3))
  })
})

describe('armarRueda', () => {
  it('cada anillo tiene más teselas que el anterior', () => {
    const porAnillo = [0, 1, 2, 3, 4, 5].map(
      (anillo) => armarRueda(6).filter((t) => t.anillo === anillo).length,
    )
    expect(porAnillo).toEqual([...porAnillo].sort((a, b) => a - b))
  })

  it('da siempre el mismo dibujo', () => {
    expect(armarRueda(6)).toEqual(armarRueda(6))
  })
})
