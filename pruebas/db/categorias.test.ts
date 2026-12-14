import { beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '@/db/conexion'
import {
  CategoriaConObras,
  CategoriaDuplicada,
  CategoriaInexistente,
  NombreDeCategoriaInvalido,
  agregarCategoria,
  buscarPorId,
  contarObrasPorCategoria,
  eliminarCategoria,
  listarCategorias,
  editarCategoria,
} from '@/db/obras'
import { categoriasConObrasEn, obrasVisiblesEn } from '@/db/publico'
import { crearDbDePrueba, idDeCategoria, obraDePrueba } from './ayuda'

let db: Db

/** Edita una categoría que sólo define el nombre. */
const renombrar = (base: Db, id: string, nombre: string) =>
  editarCategoria(base, id, { nombre, descripcion: null, medidas: null, tiempoEncargo: null })

beforeEach(async () => {
  db = await crearDbDePrueba()
})

describe('agregarCategoria', () => {
  it('agrega la categoría al final con nombre y slug', async () => {
    const nueva = await agregarCategoria(db, '  Mesas de jardín ')
    expect(nueva).toMatchObject({ nombre: 'Mesas de jardín', slug: 'mesas-de-jardin' })
    const todas = await listarCategorias(db)
    expect(todas.at(-1)?.id).toBe(nueva.id)
  })

  it('un nombre que ya existe, sin distinguir mayúsculas ni tildes, nombra a la existente', async () => {
    const error = await agregarCategoria(db, 'VIRGENES').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CategoriaDuplicada)
    expect((error as CategoriaDuplicada).existente.nombre).toBe('Vírgenes')
    expect(await listarCategorias(db)).toHaveLength(6)
  })

  it.each(['', '   ', '¿¡?!', '---'])('rechaza el nombre sin letras ni números %j', async (nombre) => {
    await expect(agregarCategoria(db, nombre)).rejects.toBeInstanceOf(NombreDeCategoriaInvalido)
    expect(await listarCategorias(db)).toHaveLength(6)
  })

  it('dos altas simultáneas con el mismo nombre crean una sola', async () => {
    const r = await Promise.allSettled([agregarCategoria(db, 'Mandalas'), agregarCategoria(db, 'mandalas')])
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    const rechazo = r.find((x) => x.status === 'rejected') as PromiseRejectedResult
    expect(rechazo.reason).toBeInstanceOf(CategoriaDuplicada)
    expect(await listarCategorias(db)).toHaveLength(7)
  })
})

describe('editarCategoria', () => {
  it('cambia nombre y slug y conserva las obras', async () => {
    const id = await idDeCategoria(db, 'lajas')
    const obra = await obraDePrueba(db)
    const r = await renombrar(db, id, 'Lajas decoradas')
    expect(r).toEqual({
      id,
      nombre: 'Lajas decoradas',
      slug: 'lajas-decoradas',
      descripcion: null,
      medidas: null,
      tiempoEncargo: null,
    })
    expect((await buscarPorId(db, obra.id))?.categoria).toEqual(r)
    expect(await obrasVisiblesEn(db, 'lajas-decoradas')).toHaveLength(1)
    expect(await obrasVisiblesEn(db, 'lajas')).toHaveLength(0)
  })

  it('editarCategoria guarda los detalles sin cambiar el nombre', async () => {
    const id = await idDeCategoria(db, 'lajas')
    const detalles = { descripcion: 'Piedras pintadas.', medidas: '20 cm', tiempoEncargo: '7 días' }
    const r = await editarCategoria(db, id, { nombre: 'Lajas', ...detalles })
    expect(r).toEqual({ id, nombre: 'Lajas', slug: 'lajas', ...detalles })
    expect((await listarCategorias(db)).find((c) => c.id === id)).toEqual(r)
  })

  it('conserva la posición de la categoría', async () => {
    const id = await idDeCategoria(db, 'simbolos-de-fe')
    const antes = (await listarCategorias(db)).map((c) => c.id)
    await renombrar(db, id, 'Símbolos grandes')
    expect((await listarCategorias(db)).map((c) => c.id)).toEqual(antes)
  })

  it('corregir sólo tildes o mayúsculas de la misma categoría funciona', async () => {
    const id = await idDeCategoria(db, 'virgenes')
    expect(await renombrar(db, id, 'VIRGENES')).toMatchObject({ nombre: 'VIRGENES', slug: 'virgenes' })
    expect(await renombrar(db, id, 'Vírgenes')).toMatchObject({ nombre: 'Vírgenes' })
  })

  it('un nombre igual al de otra categoría, sin distinguir mayúsculas ni tildes, nombra a la otra', async () => {
    const id = await idDeCategoria(db, 'lajas')
    const error = await renombrar(db, id, 'vírgenes').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CategoriaDuplicada)
    expect((error as CategoriaDuplicada).existente.nombre).toBe('Vírgenes')
    expect((await listarCategorias(db)).find((c) => c.id === id)?.nombre).toBe('Lajas')
  })

  it.each(['', '  ', '!!!'])('rechaza el nombre %j sin cambiar nada', async (nombre) => {
    const id = await idDeCategoria(db, 'lajas')
    await expect(renombrar(db, id, nombre)).rejects.toBeInstanceOf(NombreDeCategoriaInvalido)
    expect((await listarCategorias(db)).find((c) => c.id === id)?.nombre).toBe('Lajas')
  })

  it('dos renombres simultáneos al mismo nombre dejan uno solo', async () => {
    const a = await idDeCategoria(db, 'lajas')
    const b = await idDeCategoria(db, 'simbolos-de-fe')
    const r = await Promise.allSettled([renombrar(db, a, 'Nuevo'), renombrar(db, b, 'nuevo')])
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    expect((await listarCategorias(db)).filter((c) => c.slug === 'nuevo')).toHaveLength(1)
  })

  it.each(['no-es-un-id', '', '00000000-0000-0000-0000-000000000000', "x'; drop table categorias;--"])(
    'un id %j que no es de una categoría existente da CategoriaInexistente',
    async (id) => {
      await expect(renombrar(db, id, 'Algo')).rejects.toBeInstanceOf(CategoriaInexistente)
    },
  )
})

describe('eliminarCategoria', () => {
  it('quita una categoría vacía', async () => {
    const id = await idDeCategoria(db, 'tutores')
    await eliminarCategoria(db, id)
    expect((await listarCategorias(db)).some((c) => c.id === id)).toBe(false)
  })

  it('una categoría con obras visibles u ocultas no se borra y dice cuántas tiene', async () => {
    const id = await idDeCategoria(db, 'lajas')
    await obraDePrueba(db, { visible: false })
    const error = await eliminarCategoria(db, id).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(CategoriaConObras)
    expect((error as CategoriaConObras).cantidad).toBe(1)
    expect((await listarCategorias(db)).some((c) => c.id === id)).toBe(true)
  })

  it('una obra guardada a la vez que se borra la categoría nunca queda sin categoría', async () => {
    const id = await idDeCategoria(db, 'tutores')
    const [borrado, alta] = await Promise.allSettled([
      eliminarCategoria(db, id),
      obraDePrueba(db, { categoriaId: id }),
    ])
    const panel = await contarObrasPorCategoria(db)
    const existe = (await listarCategorias(db)).some((c) => c.id === id)
    if (alta.status === 'fulfilled') {
      expect(existe).toBe(true)
      expect(panel[id]).toBe(1)
      expect(borrado.status).toBe('rejected')
    } else {
      expect(existe).toBe(false)
    }
  })

  it.each(['no-es-un-id', '00000000-0000-0000-0000-000000000000'])('el id %j da CategoriaInexistente', async (id) => {
    await expect(eliminarCategoria(db, id)).rejects.toBeInstanceOf(CategoriaInexistente)
  })
})

describe('contarObrasPorCategoria', () => {
  it('cuenta las obras de cada categoría, ocultas incluidas, y 0 para las vacías', async () => {
    await obraDePrueba(db)
    await obraDePrueba(db, { visible: false })
    await obraDePrueba(db, { categoriaId: await idDeCategoria(db, 'simbolos-de-fe') })
    const cuentas = await contarObrasPorCategoria(db)
    expect(cuentas[await idDeCategoria(db, 'lajas')]).toBe(2)
    expect(cuentas[await idDeCategoria(db, 'simbolos-de-fe')]).toBe(1)
    expect(cuentas[await idDeCategoria(db, 'tutores')]).toBe(0)
  })
})

describe('el sitio público tras cambiar categorías', () => {
  it('las categorías llegan con sus detalles', async () => {
    await obraDePrueba(db, { categoriaId: await idDeCategoria(db, 'guardianes') })
    expect(await categoriasConObrasEn(db)).toEqual([
      expect.objectContaining({
        descripcion: 'Cuneros para nacimiento o bautismo.',
        medidas: '12 × 15 cm',
        tiempoEncargo: '3 días',
      }),
    ])
  })

  it('las categorías vacías no figuran y el nombre nuevo sí', async () => {
    await obraDePrueba(db)
    await renombrar(db, await idDeCategoria(db, 'lajas'), 'Lajas pintadas')
    await agregarCategoria(db, 'Vacía')
    expect((await categoriasConObrasEn(db)).map((c) => c.nombre)).toEqual(['Lajas pintadas'])
  })
})
