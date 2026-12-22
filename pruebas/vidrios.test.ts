import { describe, expect, it } from 'vitest'
import { vidrioDe } from '@/componentes/vidrios'

const categorias = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}` }))

describe('vidrioDe', () => {
  it('da un color distinto a cada una de las seis categorías del catálogo', () => {
    const vidrios = categorias.slice(0, 6).map((c) => JSON.stringify(vidrioDe(c, categorias)))
    expect(new Set(vidrios).size).toBe(6)
  })

  it('vuelve a empezar cuando hay más categorías que vidrios', () => {
    expect(vidrioDe(categorias[6], categorias)).toEqual(vidrioDe(categorias[0], categorias))
  })

  it('usa texto blanco sólo sobre cobalto', () => {
    expect(vidrioDe(categorias[1], categorias)).toEqual({
      '--vidrio': 'var(--cobalto)',
      '--sobre-vidrio': 'var(--blanco)',
    })
    expect(vidrioDe(categorias[4], categorias)).toMatchObject({ '--sobre-vidrio': 'var(--pizarra)' })
  })

  it('una categoría que no está en la lista toma el primer color', () => {
    expect(vidrioDe({ id: 'otra' }, categorias)).toEqual(vidrioDe(categorias[0], categorias))
  })
})
