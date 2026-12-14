import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Db } from '@/db/conexion'
import { buscarPorId, listarCategorias, listarParaPanel } from '@/db/obras'
import { abrirSesion } from '@/sesion/exigir'
import { usarEntornoDeSesion } from '../sesion/ayuda'
import { crearDbDePrueba, idDeCategoria, obraDePrueba } from '../db/ayuda'

const estado = vi.hoisted(() => ({
  db: undefined as unknown as Db,
  cookies: new Map<string, string>(),
  etiquetas: [] as string[],
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) => (estado.cookies.has(n) ? { name: n, value: estado.cookies.get(n) } : undefined),
    set: (n: string, v: string) => void estado.cookies.set(n, v),
    delete: (n: string) => void estado.cookies.delete(n),
  }),
  headers: async () => new Headers(),
}))
vi.mock('next/cache', () => ({ updateTag: (e: string) => void estado.etiquetas.push(e) }))
vi.mock('next/navigation', () => ({
  redirect: (destino: string) => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { destino })
  },
}))
vi.mock('@/db/conexion', async (original) => ({
  ...(await original<typeof import('@/db/conexion')>()),
  obtenerDb: async () => estado.db,
}))

const acciones = await import('@/app/panel/acciones')

/** Guarda la categoría cambiando sólo lo indicado; el resto va como está cargado. */
async function guardar(id: string, cambios: Partial<Parameters<typeof acciones.guardarCategoria>[1]> = {}) {
  const actual = (await listarCategorias(estado.db)).find((c) => c.id === id)
  return acciones.guardarCategoria(id, {
    nombre: actual?.nombre ?? 'Algo',
    descripcion: actual?.descripcion ?? '',
    medidas: actual?.medidas ?? '',
    tiempoEncargo: actual?.tiempoEncargo ?? '',
    ...cambios,
  })
}

const categoria = async (id: string) => (await listarCategorias(estado.db)).find((c) => c.id === id)

const nombres = async () => (await listarCategorias(estado.db)).map((c) => c.nombre)

describe('acciones de categorías', () => {
  usarEntornoDeSesion()
  beforeEach(async () => {
    estado.db = await crearDbDePrueba()
    estado.cookies.clear()
    estado.etiquetas.length = 0
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('sin sesión', () => {
    it('cada acción devuelve motivo sesion y la base queda igual', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      const antes = JSON.stringify(await listarCategorias(estado.db))
      const r = await Promise.all([
        acciones.agregarCategoria('Nueva'),
        guardar(id, { nombre: 'Otra', descripcion: 'Otra' }),
        acciones.borrarCategoria(await idDeCategoria(estado.db, 'tutores')),
      ])
      for (const x of r) expect(x).toMatchObject({ ok: false, motivo: 'sesion' })
      expect(JSON.stringify(await listarCategorias(estado.db))).toBe(antes)
      expect(estado.etiquetas).toEqual([])
    })

    it('con datos de cualquier tipo igual dice sesion', async () => {
      const basura = [undefined, null, 42, {}, [], 'x'.repeat(100_000)] as never[]
      for (const b of basura) {
        expect(await acciones.agregarCategoria(b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.guardarCategoria(b, b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.borrarCategoria(b)).toMatchObject({ motivo: 'sesion' })
      }
    })
  })

  describe('con sesión', () => {
    beforeEach(async () => {
      await abrirSesion()
    })

    it('agregarCategoria crea la categoría con el nombre recortado e invalida la caché', async () => {
      expect(await acciones.agregarCategoria('  Mandalas ')).toEqual({ ok: true })
      expect((await nombres()).at(-1)).toBe('Mandalas')
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('agregar un nombre existente es un error que nombra a la existente', async () => {
      const r = await acciones.agregarCategoria('virgenes')
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      expect(r.ok === false && r.mensaje).toContain('Vírgenes')
      expect(await nombres()).toHaveLength(6)
      expect(estado.etiquetas).toEqual([])
    })

    it.each(['', '   ', '¡¡¡???', 'x'.repeat(41), ' ' + 'x'.repeat(41) + ' ', undefined, null, 42, {}, ['a'], true])(
      'agregarCategoria rechaza %j con motivo datos',
      async (valor) => {
        expect(await acciones.agregarCategoria(valor as never)).toMatchObject({ ok: false, motivo: 'datos' })
        expect(await nombres()).toHaveLength(6)
        expect(estado.etiquetas).toEqual([])
      },
    )

    it('acepta un nombre de exactamente 40 caracteres', async () => {
      expect(await acciones.agregarCategoria('x'.repeat(40))).toEqual({ ok: true })
    })

    it('guardarCategoria cambia nombre y slug y las obras siguen en ella', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      const obra = await obraDePrueba(estado.db)
      expect(await guardar(id, { nombre: 'Lajas pintadas' })).toEqual({ ok: true })
      const despues = await buscarPorId(estado.db, obra.id)
      expect(despues?.categoria).toMatchObject({ id, nombre: 'Lajas pintadas', slug: 'lajas-pintadas' })
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('guardarCategoria conserva los detalles al cambiar sólo el nombre', async () => {
      const id = await idDeCategoria(estado.db, 'guardianes')
      expect(await guardar(id, { nombre: 'Cuneros' })).toEqual({ ok: true })
      expect((await listarCategorias(estado.db)).find((c) => c.id === id)).toMatchObject({
        nombre: 'Cuneros',
        descripcion: 'Cuneros para nacimiento o bautismo.',
        medidas: '12 × 15 cm',
        tiempoEncargo: '3 días',
      })
    })

    it('guardarCategoria guarda la descripción, la medida y el tiempo recortados', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      const r = await guardar(id, {
        descripcion: '  Lajas pintadas a mano. ',
        medidas: ' 20 × 30 cm ',
        tiempoEncargo: ' 5 días  ',
      })
      expect(r).toEqual({ ok: true })
      expect(await categoria(id)).toMatchObject({
        nombre: 'Lajas',
        descripcion: 'Lajas pintadas a mano.',
        medidas: '20 × 30 cm',
        tiempoEncargo: '5 días',
      })
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('los detalles vacíos o con sólo espacios quedan sin valor', async () => {
      const id = await idDeCategoria(estado.db, 'guardianes')
      expect(await guardar(id, { descripcion: '   ', medidas: '', tiempoEncargo: ' ' })).toEqual({ ok: true })
      expect(await categoria(id)).toMatchObject({ descripcion: null, medidas: null, tiempoEncargo: null })
    })

    it('acepta detalles en el límite de largo', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      const detalles = { descripcion: 'a'.repeat(300), medidas: 'b'.repeat(80), tiempoEncargo: 'c'.repeat(40) }
      expect(await guardar(id, detalles)).toEqual({ ok: true })
      expect(await categoria(id)).toMatchObject(detalles)
    })

    it.each([
      ['descripcion', 301],
      ['medidas', 81],
      ['tiempoEncargo', 41],
    ])('%s de %i letras señala el campo y no escribe nada', async (campo, largo) => {
      const id = await idDeCategoria(estado.db, 'guardianes')
      const antes = await categoria(id)
      const r = await guardar(id, { nombre: 'Cuneros', [campo]: 'a'.repeat(largo) })
      expect(r).toMatchObject({ ok: false, motivo: 'datos', campos: { [campo]: expect.any(String) } })
      expect(await categoria(id)).toEqual(antes)
      expect(estado.etiquetas).toEqual([])
    })

    it.each([undefined, null, 7, 'x', [], { nombre: 'Lajas' }, { nombre: 'Lajas', descripcion: 1 }])(
      'guardarCategoria rechaza los datos %j sin escribir',
      async (datos) => {
        const id = await idDeCategoria(estado.db, 'guardianes')
        const antes = await categoria(id)
        expect(await acciones.guardarCategoria(id, datos as never)).toMatchObject({ ok: false, motivo: 'datos' })
        expect(await categoria(id)).toEqual(antes)
        expect(estado.etiquetas).toEqual([])
      },
    )

    it('corregir sólo tildes o mayúsculas de la misma categoría funciona', async () => {
      const id = await idDeCategoria(estado.db, 'virgenes')
      expect(await guardar(id, { nombre: 'VIRGENES' })).toEqual({ ok: true })
      expect(await guardar(id, { nombre: 'Vírgenes' })).toEqual({ ok: true })
    })

    it('renombrar al nombre de otra categoría da datos y nombra a la otra', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      const r = await guardar(id, { nombre: 'SIMBOLOS DE FE' })
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      expect(r.ok === false && r.mensaje).toContain('Símbolos de fe')
      expect(await nombres()).toContain('Lajas')
      expect(estado.etiquetas).toEqual([])
    })

    it.each(['', '  ', '%%%', 'x'.repeat(41), undefined, null, 7, {}])(
      'guardarCategoria rechaza el nombre %j',
      async (valor) => {
        const id = await idDeCategoria(estado.db, 'lajas')
        expect(await guardar(id, { nombre: valor as never })).toMatchObject({ ok: false, motivo: 'datos' })
        expect(await nombres()).toContain('Lajas')
      },
    )

    it.each([undefined, null, 5, {}, [], 'abc', '', '00000000-0000-0000-0000-000000000000'])(
      'un id %j que no es de una categoría da datos y no toca nada',
      async (id) => {
        const antes = JSON.stringify(await listarCategorias(estado.db))
        expect(await guardar(id as never, { nombre: 'Algo' })).toMatchObject({ ok: false, motivo: 'datos' })
        expect(await acciones.borrarCategoria(id as never)).toMatchObject({ ok: false, motivo: 'datos' })
        expect(JSON.stringify(await listarCategorias(estado.db))).toBe(antes)
        expect(estado.etiquetas).toEqual([])
      },
    )

    it('borrar una categoría con obras, aunque estén ocultas, da datos y no borra nada', async () => {
      const id = await idDeCategoria(estado.db, 'lajas')
      await obraDePrueba(estado.db, { visible: false })
      const r = await acciones.borrarCategoria(id)
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      expect(r.ok === false && r.mensaje).toContain('Lajas')
      expect(await nombres()).toContain('Lajas')
      expect(await listarParaPanel(estado.db)).toHaveLength(1)
      expect(estado.etiquetas).toEqual([])
    })

    it('borrar una vacía la quita e invalida la caché', async () => {
      const id = await idDeCategoria(estado.db, 'tutores')
      expect(await acciones.borrarCategoria(id)).toEqual({ ok: true })
      expect(await nombres()).not.toContain('Tutores')
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('un fallo interno no filtra detalles al cliente', async () => {
      estado.db = { select: () => { throw new Error('secreto-interno') } } as unknown as Db
      const r = await acciones.agregarCategoria('Algo')
      expect(r).toMatchObject({ ok: false, motivo: 'error' })
      expect(JSON.stringify(r)).not.toContain('secreto-interno')
    })
  })
})
