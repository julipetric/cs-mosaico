import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import type { Db } from '@/db/conexion'
import { fotos, ingresosFallidos } from '@/db/esquema'
import { buscarPorId, listarParaPanel } from '@/db/obras'
import { crearHash } from '@/sesion/clave'
import { abrirSesion } from '@/sesion/exigir'
import { claveAleatoria, usarEntornoDeSesion } from '../sesion/ayuda'
import { crearDbDePrueba, obraDePrueba } from '../db/ayuda'

const estado = vi.hoisted(() => ({
  db: undefined as unknown as Db,
  cookies: new Map<string, string>(),
  etiquetas: [] as string[],
  borrados: [] as string[][],
  despues: [] as (() => unknown)[],
  fallaElAlmacen: false,
  cabeceras: new Headers(),
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) => (estado.cookies.has(n) ? { name: n, value: estado.cookies.get(n) } : undefined),
    set: (n: string, v: string) => void estado.cookies.set(n, v),
    delete: (n: string) => void estado.cookies.delete(n),
  }),
  headers: async () => estado.cabeceras,
}))
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (tarea: () => unknown) => void estado.despues.push(tarea),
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
vi.mock('@/fotos/almacen', async (original) => ({
  ...(await original<typeof import('@/fotos/almacen')>()),
  obtenerAlmacen: () => ({
    guardar: async () => '',
    borrar: async (urls: string[]) => {
      if (estado.fallaElAlmacen) throw new Error('el almacén no responde')
      estado.borrados.push(urls)
    },
  }),
}))

/** Ejecuta lo que la acción dejó para después de responder. */
async function terminarRespuesta() {
  for (const tarea of estado.despues.splice(0)) await tarea()
}

const acciones = await import('@/app/panel/acciones')

const MENSAJE_PAUSA = 'Demasiados intentos. Probá de nuevo en 15 minutos.'

describe('acciones del panel', () => {
  usarEntornoDeSesion()
  beforeEach(async () => {
    estado.db = await crearDbDePrueba()
    estado.cookies.clear()
    estado.etiquetas.length = 0
    estado.borrados.length = 0
    estado.despues.length = 0
    estado.fallaElAlmacen = false
    estado.cabeceras = new Headers({ 'x-forwarded-for': '203.0.113.7' })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('sin sesión', () => {
    it('cada acción devuelve motivo sesion y la base queda igual', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible', stock: 2, precio: 1000 })
      const antes = JSON.stringify(await listarParaPanel(estado.db))
      const resultados = await Promise.all([
        acciones.guardarPrecio(o.id, '45.000'),
        acciones.guardarEstado(o.id, 'vendida'),
        acciones.guardarVisible(o.id, false),
        acciones.venderUnaObra(o.id),
        acciones.borrarObra(o.id),
      ])
      for (const r of resultados) expect(r).toMatchObject({ ok: false, motivo: 'sesion' })
      expect(JSON.stringify(await listarParaPanel(estado.db))).toBe(antes)
      expect(estado.etiquetas).toEqual([])
      expect(estado.borrados).toEqual([])
    })

    it('con datos de cualquier tipo igual dice sesion, sin leer nada', async () => {
      const basura = [undefined, null, 42, {}, [], 'x'.repeat(100_000)] as never[]
      for (const b of basura) {
        expect(await acciones.guardarPrecio(b, b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.guardarEstado(b, b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.guardarVisible(b, b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.venderUnaObra(b)).toMatchObject({ motivo: 'sesion' })
        expect(await acciones.borrarObra(b)).toMatchObject({ motivo: 'sesion' })
      }
    })
  })

  describe('con sesión', () => {
    beforeEach(async () => {
      await abrirSesion()
    })

    it('guardarPrecio guarda 45000 desde "45.000" y desde "$ 45.000"', async () => {
      const o = await obraDePrueba(estado.db)
      expect(await acciones.guardarPrecio(o.id, '45.000')).toEqual({ ok: true })
      expect((await buscarPorId(estado.db, o.id))?.precio).toBe(45000)
      await acciones.guardarPrecio(o.id, '$ 52.500')
      expect((await buscarPorId(estado.db, o.id))?.precio).toBe(52500)
      expect(estado.etiquetas).toEqual(['obras', 'obras'])
    })

    it('guardarPrecio con texto vacío guarda "sin precio"', async () => {
      const o = await obraDePrueba(estado.db, { precio: 9000 })
      expect(await acciones.guardarPrecio(o.id, '   ')).toEqual({ ok: true })
      expect((await buscarPorId(estado.db, o.id))?.precio).toBeNull()
    })

    it.each(['abc', '12,5', '-4', '0', '1.2.3', '999999999999999999999', '1e6'])(
      'rechaza el precio %j con motivo datos y sin cambiar nada',
      async (texto) => {
        const o = await obraDePrueba(estado.db, { precio: 9000 })
        const r = await acciones.guardarPrecio(o.id, texto)
        expect(r).toMatchObject({ ok: false, motivo: 'datos' })
        expect((await buscarPorId(estado.db, o.id))?.precio).toBe(9000)
        expect(estado.etiquetas).toEqual([])
      },
    )

    it('rechaza un texto de precio enorme sin procesarlo', async () => {
      const o = await obraDePrueba(estado.db, { precio: 9000 })
      expect(await acciones.guardarPrecio(o.id, '9'.repeat(100_000))).toMatchObject({ motivo: 'datos' })
      expect((await buscarPorId(estado.db, o.id))?.precio).toBe(9000)
    })

    it('rechaza argumentos de tipo equivocado', async () => {
      const o = await obraDePrueba(estado.db, { precio: 9000 })
      const malos = [undefined, null, 5, {}, ['x']] as never[]
      for (const m of malos) {
        expect(await acciones.guardarPrecio(o.id, m)).toMatchObject({ motivo: 'datos' })
        expect(await acciones.guardarPrecio(m, '1000')).toMatchObject({ motivo: 'datos' })
        expect(await acciones.guardarEstado(o.id, m)).toMatchObject({ motivo: 'datos' })
        expect(await acciones.guardarVisible(o.id, m)).toMatchObject({ motivo: 'datos' })
        expect(await acciones.venderUnaObra(m)).toMatchObject({ motivo: 'datos' })
        expect(await acciones.borrarObra(m)).toMatchObject({ motivo: 'datos' })
      }
      expect(await acciones.guardarVisible(o.id, 'true' as never)).toMatchObject({ motivo: 'datos' })
      expect(estado.etiquetas).toEqual([])
      expect((await buscarPorId(estado.db, o.id))?.precio).toBe(9000)
    })

    it('rechaza un estado desconocido', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible' })
      expect(await acciones.guardarEstado(o.id, 'regalada' as never)).toMatchObject({
        ok: false,
        motivo: 'datos',
      })
      expect((await buscarPorId(estado.db, o.id))?.estado).toBe('disponible')
    })

    it('un id inexistente o mal formado devuelve datos y pide recargar la lista', async () => {
      const inexistente = '00000000-0000-4000-8000-000000000000'
      for (const id of [inexistente, 'no-es-un-id', "'; drop table obras; --"]) {
        for (const r of [
          await acciones.guardarPrecio(id, '1000'),
          await acciones.guardarEstado(id, 'vendida'),
          await acciones.guardarVisible(id, false),
          await acciones.venderUnaObra(id),
          await acciones.borrarObra(id),
        ]) {
          expect(r).toMatchObject({ ok: false, motivo: 'datos' })
          if (!r.ok) expect(r.mensaje).toMatch(/recargá la lista/i)
        }
      }
      expect(estado.etiquetas).toEqual([])
    })

    it('guardarEstado cambia el estado y el stock sigue al estado', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible', stock: 3 })
      expect(await acciones.guardarEstado(o.id, 'por_encargo')).toEqual({ ok: true })
      const luego = await buscarPorId(estado.db, o.id)
      expect(luego).toMatchObject({ estado: 'por_encargo', stock: null })
      await acciones.guardarEstado(o.id, 'disponible')
      expect((await buscarPorId(estado.db, o.id))?.stock).toBe(1)
      expect(estado.etiquetas).toEqual(['obras', 'obras'])
    })

    it('guardarVisible oculta y muestra', async () => {
      const o = await obraDePrueba(estado.db)
      expect(await acciones.guardarVisible(o.id, false)).toEqual({ ok: true })
      expect((await buscarPorId(estado.db, o.id))?.visible).toBe(false)
      await acciones.guardarVisible(o.id, true)
      expect((await buscarPorId(estado.db, o.id))?.visible).toBe(true)
    })

    it('venderUnaObra descuenta y dice cuántas quedan', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible', stock: 3 })
      expect(await acciones.venderUnaObra(o.id)).toEqual({ ok: true, mensaje: 'Quedan 2.' })
      expect(await acciones.venderUnaObra(o.id)).toEqual({ ok: true, mensaje: 'Queda 1.' })
      expect((await buscarPorId(estado.db, o.id))?.stock).toBe(1)
    })

    it('doble toque con stock 1: queda vendida una sola vez, sin error ni stock negativo', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible', stock: 1 })
      const [a, b] = await Promise.all([acciones.venderUnaObra(o.id), acciones.venderUnaObra(o.id)])
      expect(a.ok).toBe(true)
      expect(b.ok).toBe(true)
      expect(await buscarPorId(estado.db, o.id)).toMatchObject({ estado: 'vendida', stock: null })
      const c = await acciones.venderUnaObra(o.id)
      expect(c).toMatchObject({ ok: true })
      expect((await buscarPorId(estado.db, o.id))?.stock).toBeNull()
    })

    it('venderUnaObra con stock 1 dice que quedó como vendida', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'disponible', stock: 1 })
      expect(await acciones.venderUnaObra(o.id)).toEqual({ ok: true, mensaje: 'Quedó como vendida.' })
    })

    it('venderUnaObra sobre una obra por encargo no cambia nada y devuelve datos', async () => {
      const o = await obraDePrueba(estado.db, { estado: 'por_encargo' })
      expect(await acciones.venderUnaObra(o.id)).toMatchObject({ ok: false, motivo: 'datos' })
      expect((await buscarPorId(estado.db, o.id))?.estado).toBe('por_encargo')
    })

    it('borrarObra borra la obra y sus fotos del almacén', async () => {
      const o = await obraDePrueba(estado.db)
      const r = await acciones.borrarObra(o.id)
      expect(r).toEqual({ ok: true })
      expect(await buscarPorId(estado.db, o.id)).toBeNull()
      expect(await estado.db.select().from(fotos).where(eq(fotos.obraId, o.id))).toEqual([])
      // La respuesta y la invalidación no esperan a los archivos: se borran después.
      expect(estado.etiquetas).toEqual(['obras'])
      expect(estado.borrados).toEqual([])
      await terminarRespuesta()
      expect(estado.borrados).toHaveLength(1)
      expect(estado.borrados[0]).toHaveLength(3)
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('si el almacén falla, la obra queda borrada, se registra el error y el resultado es ok', async () => {
      const o = await obraDePrueba(estado.db)
      estado.fallaElAlmacen = true
      expect(await acciones.borrarObra(o.id)).toEqual({ ok: true })
      expect(await buscarPorId(estado.db, o.id)).toBeNull()
      await terminarRespuesta()
      expect(console.error).toHaveBeenCalled()
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('un fallo inesperado devuelve error sin detalles internos y se registra', async () => {
      const o = await obraDePrueba(estado.db)
      const roto = vi.spyOn(estado.db, 'transaction').mockRejectedValueOnce(new Error('select secreto from tabla_interna'))
      const r = await acciones.guardarVisible(o.id, false)
      roto.mockRestore()
      expect(r).toMatchObject({ ok: false, motivo: 'error' })
      expect(JSON.stringify(r)).not.toMatch(/secreto|tabla_interna|Error:/)
      expect(console.error).toHaveBeenCalled()
      expect(estado.etiquetas).toEqual([])
    })

    it('cambiar una obra no toca a las demás', async () => {
      const a = await obraDePrueba(estado.db, { titulo: 'Una', precio: 100 })
      const b = await obraDePrueba(estado.db, { titulo: 'Otra', precio: 200 })
      await acciones.guardarPrecio(a.id, '300')
      expect((await buscarPorId(estado.db, b.id))?.precio).toBe(200)
    })
  })

  describe('ingresar', () => {
    let clave: string
    beforeEach(async () => {
      clave = claveAleatoria()
      process.env.CLAVE_HASH = await crearHash(clave)
    })

    it('con la clave correcta abre la sesión y limpia los fallos', async () => {
      await acciones.ingresar('incorrecta')
      expect(await estado.db.select().from(ingresosFallidos)).toHaveLength(1)
      expect(await acciones.ingresar(clave)).toEqual({ ok: true })
      expect(estado.cookies.size).toBe(1)
      expect(await estado.db.select().from(ingresosFallidos)).toHaveLength(0)
      const o = await obraDePrueba(estado.db)
      expect(await acciones.guardarVisible(o.id, false)).toEqual({ ok: true })
    })

    it('una clave errónea devuelve datos con un mensaje claro y no abre sesión', async () => {
      const r = await acciones.ingresar('incorrecta')
      expect(r).toEqual({ ok: false, motivo: 'datos', mensaje: 'Esa clave no es. Probá de nuevo.' })
      expect(estado.cookies.size).toBe(0)
    })

    it('la sexta clave errónea devuelve la pausa y la séptima aun con la clave correcta', async () => {
      for (let i = 0; i < 5; i++) {
        expect(await acciones.ingresar('mal' + i)).toMatchObject({ mensaje: 'Esa clave no es. Probá de nuevo.' })
      }
      expect(await acciones.ingresar('mal6')).toMatchObject({ ok: false, mensaje: MENSAJE_PAUSA })
      expect(await acciones.ingresar(clave)).toMatchObject({ ok: false, mensaje: MENSAJE_PAUSA })
      expect(estado.cookies.size).toBe(0)
    })

    it('rechaza una clave que no es texto o es vacía sin gastar un intento', async () => {
      for (const c of [undefined, null, 5, {}, '', 'x'.repeat(5000)] as never[]) {
        expect(await acciones.ingresar(c)).toMatchObject({ ok: false, motivo: 'datos' })
      }
      expect(await estado.db.select().from(ingresosFallidos)).toHaveLength(0)
    })

    it('sin CLAVE_HASH o sin SECRETO_SESION devuelve error simple, sin nombrar variables', async () => {
      for (const variable of ['CLAVE_HASH', 'SECRETO_SESION']) {
        const guardado = process.env[variable]
        delete process.env[variable]
        const r = await acciones.ingresar('lo que sea')
        process.env[variable] = guardado
        expect(r).toMatchObject({ ok: false, motivo: 'error' })
        expect(JSON.stringify(r)).not.toMatch(/CLAVE_HASH|SECRETO_SESION/)
      }
      expect(estado.cookies.size).toBe(0)
    })

    it('el registro de errores no incluye la clave tecleada', async () => {
      delete process.env.CLAVE_HASH
      await acciones.ingresar('mi-clave-secreta-123')
      const registrado = JSON.stringify(vi.mocked(console.error).mock.calls)
      expect(registrado).not.toContain('mi-clave-secreta-123')
    })
  })

  describe('salir', () => {
    it('borra la cookie y lleva al ingreso', async () => {
      await abrirSesion()
      await expect(acciones.salir()).rejects.toMatchObject({ destino: '/panel/ingresar' })
      expect(estado.cookies.size).toBe(0)
    })
  })
})
