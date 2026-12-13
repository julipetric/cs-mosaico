import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }))
const obtenerDb = vi.hoisted(() => vi.fn(async () => {
  throw new Error('no debería consultarse la base')
}))
vi.mock('@/db/conexion', () => ({ obtenerDb }))

const { obraPorSlug, obrasVisibles } = await import('@/db/publico')

describe('consultas públicas con valores que no son un slug', () => {
  it('obraPorSlug devuelve null sin consultar la base', async () => {
    expect(await obraPorSlug('\u0000')).toBeNull()
    expect(await obraPorSlug('No Es Slug')).toBeNull()
    expect(obtenerDb).not.toHaveBeenCalled()
  })

  it('obrasVisibles con una categoría que no es un slug devuelve una lista vacía sin consultar', async () => {
    expect(await obrasVisibles('\u0000')).toEqual([])
    expect(obtenerDb).not.toHaveBeenCalled()
  })
})
