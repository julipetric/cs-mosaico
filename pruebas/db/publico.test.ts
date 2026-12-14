import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }))
const obtenerDb = vi.hoisted(() => vi.fn(async () => {
  throw new Error('no debería consultarse la base')
}))
vi.mock('@/db/conexion', async (original) => ({
  ...(await original<typeof import('@/db/conexion')>()),
  obtenerDb,
}))

const { obraPorSlug, obrasVisibles, obrasVisiblesEn } = await import('@/db/publico')
const { crearDbDePrueba, idDeCategoria, obraDePrueba } = await import('./ayuda')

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

describe('obrasVisiblesEn', () => {
  it('el filtro de ambiente incluye las obras para ambos', async () => {
    const db = await crearDbDePrueba()
    const tutores = await idDeCategoria(db, 'tutores')
    await obraDePrueba(db, { titulo: 'Afuera', ambiente: 'exterior' })
    await obraDePrueba(db, { titulo: 'Adentro', ambiente: 'interior' })
    await obraDePrueba(db, { titulo: 'Donde sea', ambiente: 'ambos', categoriaId: tutores })
    await obraDePrueba(db, { titulo: 'Sin definir' })
    const titulos = async (categoria?: string, ambiente?: 'exterior' | 'interior') =>
      (await obrasVisiblesEn(db, categoria, ambiente)).map((o) => o.titulo).sort()

    expect(await titulos(undefined, 'exterior')).toEqual(['Afuera', 'Donde sea'])
    expect(await titulos(undefined, 'interior')).toEqual(['Adentro', 'Donde sea'])
    expect(await titulos()).toEqual(['Adentro', 'Afuera', 'Donde sea', 'Sin definir'])
    expect(await titulos('tutores', 'exterior')).toEqual(['Donde sea'])
    expect(await titulos('lajas', 'exterior')).toEqual(['Afuera'])
  })
})
