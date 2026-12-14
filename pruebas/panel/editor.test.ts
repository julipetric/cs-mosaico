import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eq, sql } from 'drizzle-orm'
import type { Db } from '@/db/conexion'
import { fotos } from '@/db/esquema'
import { buscarPorId, listarCategorias, listarParaPanel } from '@/db/obras'
import { abrirSesion, cerrarSesion } from '@/sesion/exigir'
import { usarEntornoDeSesion } from '../sesion/ayuda'
import { crearDbDePrueba, fotoSuelta, idDeCategoria, obraDePrueba } from '../db/ayuda'

const estado = vi.hoisted(() => ({
  db: undefined as unknown as Db,
  cookies: new Map<string, string>(),
  etiquetas: [] as string[],
  archivos: new Map<string, Buffer>(),
  borrados: [] as string[][],
  despues: [] as (() => unknown)[],
  fallaElAlmacen: false,
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) => (estado.cookies.has(n) ? { name: n, value: estado.cookies.get(n) } : undefined),
    set: (n: string, v: string) => void estado.cookies.set(n, v),
    delete: (n: string) => void estado.cookies.delete(n),
  }),
  headers: async () => new Headers(),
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
    guardar: async (ruta: string, datos: Buffer) => {
      estado.archivos.set(`/_local/${ruta}`, datos)
      return `/_local/${ruta}`
    },
    borrar: async (urls: string[]) => {
      if (estado.fallaElAlmacen) throw new Error('el almacén no responde')
      estado.borrados.push(urls)
      for (const u of urls) estado.archivos.delete(u)
    },
  }),
}))

/** Ejecuta lo que la acción dejó para después de responder. */
async function terminarRespuesta() {
  for (const tarea of estado.despues.splice(0)) await tarea()
}

const acciones = await import('@/app/panel/acciones')
const { POST } = await import('@/app/panel/fotos/route')

type Formulario = Parameters<typeof acciones.guardarObra>[1]

async function formulario(cambios: Partial<Formulario> = {}): Promise<Formulario> {
  return {
    titulo: 'Hogar',
    categoriaId: await idDeCategoria(estado.db, 'lajas'),
    categoriaNueva: '',
    estado: 'por_encargo',
    precio: '',
    stock: null,
    medidas: '',
    tiempoEncargo: '',
    ambiente: '',
    descripcion: '',
    destacada: false,
    visible: true,
    fotoIds: [(await fotoSuelta(estado.db, Math.floor(Math.random() * 1e9))).id],
    ...cambios,
  }
}

const cantidadDeObras = async () => (await listarParaPanel(estado.db)).length
const cantidadDeCategorias = async () => (await listarCategorias(estado.db)).length
const UUID_AJENO = '3f2b8d1e-9c4a-4b7e-8a51-0d6c2e9f7a10'

describe('guardarObra', () => {
  usarEntornoDeSesion()
  beforeEach(async () => {
    estado.db = await crearDbDePrueba()
    estado.cookies.clear()
    estado.etiquetas.length = 0
    estado.archivos.clear()
    estado.borrados.length = 0
    estado.despues.length = 0
    estado.fallaElAlmacen = false
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('sin sesión devuelve sesion, no lee el cuerpo y no guarda nada', async () => {
    const f = await formulario()
    for (const basura of [f, undefined, null, 42, 'x'.repeat(100_000), {}] as never[]) {
      expect(await acciones.guardarObra(null, basura)).toMatchObject({ ok: false, motivo: 'sesion' })
    }
    expect(await cantidadDeObras()).toBe(0)
    expect(estado.etiquetas).toEqual([])
  })

  describe('con sesión', () => {
    beforeEach(async () => {
      await abrirSesion()
    })

    it('sin título, categoría ni foto devuelve esos campos y no guarda', async () => {
      const r = await acciones.guardarObra(
        null,
        await formulario({ titulo: '   ', categoriaId: '', categoriaNueva: ' ', fotoIds: [] }),
      )
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      expect(Object.keys((r as { campos: object }).campos).sort()).toEqual(['categoria', 'fotos', 'titulo'])
      expect(await cantidadDeObras()).toBe(0)
      expect(estado.etiquetas).toEqual([])
    })

    it('con 11 fotos dice que se puede subir hasta 10', async () => {
      const ids = []
      for (let n = 0; n < 11; n++) ids.push((await fotoSuelta(estado.db, n)).id)
      const r = await acciones.guardarObra(null, await formulario({ fotoIds: ids }))
      expect(r).toMatchObject({ ok: false, campos: { fotos: 'Podés subir hasta 10 fotos por obra.' } })
      expect(await cantidadDeObras()).toBe(0)
    })

    it('acepta 10 fotos', async () => {
      const ids = []
      for (let n = 0; n < 10; n++) ids.push((await fotoSuelta(estado.db, n)).id)
      const r = await acciones.guardarObra(null, await formulario({ fotoIds: ids }))
      expect(r.ok).toBe(true)
      const obra = (await listarParaPanel(estado.db))[0]
      expect(obra.fotos.map((x) => x.id)).toEqual(ids)
    })

    it.each([
      ['título de 121 caracteres', { titulo: 'a'.repeat(121) }, 'titulo'],
      ['medidas de 81 caracteres', { medidas: 'a'.repeat(81) }, 'medidas'],
      ['tiempo de encargo de 41 caracteres', { tiempoEncargo: 'a'.repeat(41) }, 'tiempoEncargo'],
      ['ambiente desconocido', { ambiente: 'subsuelo' }, 'ambiente'],
      ['descripción de 2001 caracteres', { descripcion: 'a'.repeat(2001) }, 'descripcion'],
      ['categoría nueva de 41 caracteres', { categoriaId: '', categoriaNueva: 'a'.repeat(41) }, 'categoria'],
      ['categoría nueva sin letras ni números', { categoriaId: '', categoriaNueva: '!!! ???' }, 'categoria'],
      ['stock 0', { estado: 'disponible', stock: 0 }, 'stock'],
      ['stock 1000', { estado: 'disponible', stock: 1000 }, 'stock'],
      ['stock decimal', { estado: 'disponible', stock: 1.5 }, 'stock'],
      ['stock como texto', { estado: 'disponible', stock: '3' }, 'stock'],
      ['estado desconocido', { estado: 'regalada' }, 'estado'],
      ['precio con sólo "$"', { precio: '$' }, 'precio'],
      ['precio sin dígitos', { precio: 'mucho' }, 'precio'],
      ['precio de otro tipo', { precio: 45000 }, 'precio'],
      ['título de otro tipo', { titulo: 7 }, 'titulo'],
      ['categoría de otro tipo', { categoriaId: { a: 1 } }, 'categoria'],
      ['categoría con forma de id inválida', { categoriaId: 'no-es-un-id' }, 'categoria'],
      ['fotos que no son una lista', { fotoIds: 'abc' }, 'fotos'],
      ['fotos con ids inválidos', { fotoIds: ['1', '2'] }, 'fotos'],
      ['fotos con elementos de otro tipo', { fotoIds: [1, null] }, 'fotos'],
      ['fotos repetidas', { fotoIds: [UUID_AJENO, UUID_AJENO] }, 'fotos'],
    ])('rechaza %s señalando el campo %s', async (_nombre, cambios, campo) => {
      const r = await acciones.guardarObra(null, { ...(await formulario()), ...cambios } as never)
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      const campos = (r as { campos: Record<string, string> }).campos
      expect(Object.keys(campos)).toContain(campo)
      expect(campos[campo]).toMatch(/\S/)
      expect(await cantidadDeObras()).toBe(0)
    })

    it('rechaza lo que no es un objeto, con un mensaje general', async () => {
      for (const basura of [undefined, null, 42, 'texto', [], true] as never[]) {
        const r = await acciones.guardarObra(null, basura)
        expect(r).toMatchObject({ ok: false, motivo: 'datos' })
        expect(r).not.toHaveProperty('campos.titulo')
      }
      expect(await cantidadDeObras()).toBe(0)
    })

    it('rechaza un id de obra que no es un id', async () => {
      const r = await acciones.guardarObra('nada' as never, await formulario())
      expect(r).toMatchObject({ ok: false, motivo: 'datos' })
      expect(await cantidadDeObras()).toBe(0)
    })

    it('crea la obra, devuelve su id y renueva el sitio', async () => {
      const f = await formulario({
        titulo: 'Corazón de lajas',
        estado: 'disponible',
        stock: 3,
        precio: '$ 45.000',
        medidas: '30 x 40 cm',
        descripcion: 'Hecha a mano.',
        destacada: true,
      })
      const r = await acciones.guardarObra(null, f)
      expect(r).toMatchObject({ ok: true })
      const id = (r as { id: string }).id
      const obra = await buscarPorId(estado.db, id)
      expect(obra).toMatchObject({
        slug: 'corazon-de-lajas',
        titulo: 'Corazón de lajas',
        precio: 45000,
        stock: 3,
        medidas: '30 x 40 cm',
        descripcion: 'Hecha a mano.',
        destacada: true,
        visible: true,
        estado: 'disponible',
      })
      expect(obra?.fotos.map((x) => x.id)).toEqual(f.fotoIds)
      expect(estado.etiquetas).toEqual(['obras'])
    })

    it('medidas, tiempo y ambiente vacíos quedan sin valor y heredan de la categoría', async () => {
      const r = await acciones.guardarObra(
        null,
        await formulario({ medidas: '   ', tiempoEncargo: '', ambiente: '' }),
      )
      expect(await buscarPorId(estado.db, (r as { id: string }).id)).toMatchObject({
        medidas: null,
        tiempoEncargo: null,
        ambiente: null,
      })
    })

    it('guarda el tiempo de encargo recortado y el ambiente, también al editar', async () => {
      const r = await acciones.guardarObra(
        null,
        await formulario({ tiempoEncargo: '  7 días ', ambiente: 'ambos' }),
      )
      const id = (r as { id: string }).id
      const obra = await buscarPorId(estado.db, id)
      expect(obra).toMatchObject({ tiempoEncargo: '7 días', ambiente: 'ambos' })
      const e = await acciones.guardarObra(
        id,
        await formulario({ tiempoEncargo: '   ', ambiente: 'interior', fotoIds: obra!.fotos.map((x) => x.id) }),
      )
      expect(e.ok).toBe(true)
      expect(await buscarPorId(estado.db, id)).toMatchObject({ tiempoEncargo: null, ambiente: 'interior' })
    })

    it('el precio vacío guarda "sin precio" y el stock sólo vale con la obra disponible', async () => {
      const r = await acciones.guardarObra(null, await formulario({ precio: '  ', estado: 'por_encargo', stock: 5 }))
      const obra = await buscarPorId(estado.db, (r as { id: string }).id)
      expect(obra).toMatchObject({ precio: null, stock: null })
      const d = await acciones.guardarObra(null, await formulario({ estado: 'disponible', stock: null }))
      expect((await buscarPorId(estado.db, (d as { id: string }).id))?.stock).toBe(1)
    })

    it('crea la categoría nueva junto con la obra y la asigna', async () => {
      const antes = await cantidadDeCategorias()
      const r = await acciones.guardarObra(
        null,
        await formulario({ categoriaId: '', categoriaNueva: '  Móviles  ' }),
      )
      expect(r.ok).toBe(true)
      expect(await cantidadDeCategorias()).toBe(antes + 1)
      const obra = await buscarPorId(estado.db, (r as { id: string }).id)
      expect(obra?.categoria).toMatchObject({ nombre: 'Móviles', slug: 'moviles' })
    })

    it('reutiliza la categoría existente con el mismo slug', async () => {
      const antes = await cantidadDeCategorias()
      const r = await acciones.guardarObra(
        null,
        await formulario({ categoriaId: '', categoriaNueva: 'VIRGENES' }),
      )
      expect(r.ok).toBe(true)
      expect(await cantidadDeCategorias()).toBe(antes)
      const obra = await buscarPorId(estado.db, (r as { id: string }).id)
      expect(obra?.categoria.slug).toBe('virgenes')
    })

    it('no crea la categoría nueva si la obra no se guarda', async () => {
      const antes = await cantidadDeCategorias()
      const ajena = await obraDePrueba(estado.db)
      const r = await acciones.guardarObra(
        null,
        await formulario({ categoriaId: '', categoriaNueva: 'Móviles', fotoIds: [ajena.fotos[0].id] }),
      )
      expect(r).toMatchObject({ ok: false, campos: { fotos: expect.any(String) } })
      expect(await cantidadDeCategorias()).toBe(antes)
      expect((await buscarPorId(estado.db, ajena.id))?.fotos).toHaveLength(1)
    })

    it('una categoría que no existe señala el campo categoría', async () => {
      const r = await acciones.guardarObra(null, await formulario({ categoriaId: UUID_AJENO }))
      expect(r).toMatchObject({ ok: false, motivo: 'datos', campos: { categoria: expect.any(String) } })
      expect(await cantidadDeObras()).toBe(0)
    })

    it('rechaza la foto de otra obra sin quitársela', async () => {
      const ajena = await obraDePrueba(estado.db, { titulo: 'Ajena' })
      const r = await acciones.guardarObra(null, await formulario({ fotoIds: [ajena.fotos[0].id] }))
      expect(r).toMatchObject({
        ok: false,
        campos: {
          fotos: 'Alguna foto ya no está disponible. Quitala y volvé a subirla.',
          [`foto:${ajena.fotos[0].id}`]: expect.stringContaining('Quitala'),
        },
      })
      expect((await buscarPorId(estado.db, ajena.id))?.fotos).toHaveLength(1)
      expect(await cantidadDeObras()).toBe(1)
    })

    it('identifica la foto que ya no existe entre las que sí', async () => {
      const buena = await fotoSuelta(estado.db, 5)
      const r = await acciones.guardarObra(null, await formulario({ fotoIds: [buena.id, UUID_AJENO] }))
      const campos = (r as { campos: Record<string, string> }).campos
      expect(Object.keys(campos).sort()).toEqual(['foto:' + UUID_AJENO, 'fotos'].sort())
    })

    it('rechaza una foto inexistente y fotos repetidas', async () => {
      const suelta = await fotoSuelta(estado.db, 77)
      const inexistente = await acciones.guardarObra(null, await formulario({ fotoIds: [UUID_AJENO] }))
      expect(inexistente).toMatchObject({ ok: false, campos: { fotos: expect.any(String) } })
      const repetidas = await acciones.guardarObra(null, await formulario({ fotoIds: [suelta.id, suelta.id] }))
      expect(repetidas).toMatchObject({ ok: false, campos: { fotos: expect.any(String) } })
      expect(await cantidadDeObras()).toBe(0)
    })

    it('un doble guardado de lo mismo crea una sola obra', async () => {
      const f = await formulario()
      const [a, b] = await Promise.all([acciones.guardarObra(null, f), acciones.guardarObra(null, f)])
      expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1)
      expect(await cantidadDeObras()).toBe(1)
    })

    it('no revela detalles internos cuando falla la base', async () => {
      const f = await formulario()
      await estado.db.execute(sql`drop table obras cascade`)
      const r = await acciones.guardarObra(null, f)
      expect(r).toMatchObject({ ok: false, motivo: 'error' })
      expect(JSON.stringify(r)).not.toMatch(/obras|relation|sql|drop/i)
    })

    describe('al editar', () => {
      it('conserva el slug aunque cambie el título', async () => {
        const o = await obraDePrueba(estado.db, { titulo: 'Hogar' })
        const r = await acciones.guardarObra(
          o.id,
          await formulario({ titulo: 'Otro nombre', fotoIds: o.fotos.map((x) => x.id) }),
        )
        expect(r).toMatchObject({ ok: true, id: o.id })
        const despues = await buscarPorId(estado.db, o.id)
        expect(despues).toMatchObject({ slug: 'hogar', titulo: 'Otro nombre' })
      })

      it('borra del almacén la foto que se quitó, una vez guardada la obra', async () => {
        const a = await fotoSuelta(estado.db, 1)
        const b = await fotoSuelta(estado.db, 2)
        const o = await obraDePrueba(estado.db, { fotoIds: [a.id, b.id] })
        const r = await acciones.guardarObra(o.id, await formulario({ fotoIds: [b.id] }))
        expect(r.ok).toBe(true)
        expect((await buscarPorId(estado.db, o.id))?.fotos.map((x) => x.id)).toEqual([b.id])
        expect(estado.borrados).toEqual([])
        expect(estado.etiquetas).toEqual(['obras'])
        await terminarRespuesta()
        expect(estado.borrados).toEqual([[a.url480, a.url960, a.url1800]])
      })

      it('si el almacén falla al borrar, el guardado sigue siendo correcto', async () => {
        const a = await fotoSuelta(estado.db, 1)
        const b = await fotoSuelta(estado.db, 2)
        const o = await obraDePrueba(estado.db, { fotoIds: [a.id, b.id] })
        estado.fallaElAlmacen = true
        const r = await acciones.guardarObra(o.id, await formulario({ fotoIds: [b.id] }))
        expect(r.ok).toBe(true)
        await terminarRespuesta()
        expect(console.error).toHaveBeenCalled()
        expect((await buscarPorId(estado.db, o.id))?.fotos).toHaveLength(1)
      })

      it('no borra del almacén si el guardado falla', async () => {
        const a = await fotoSuelta(estado.db, 1)
        const b = await fotoSuelta(estado.db, 2)
        const o = await obraDePrueba(estado.db, { fotoIds: [a.id, b.id] })
        const r = await acciones.guardarObra(o.id, await formulario({ titulo: '', fotoIds: [b.id] }))
        expect(r.ok).toBe(false)
        expect(estado.borrados).toEqual([])
        expect((await buscarPorId(estado.db, o.id))?.fotos).toHaveLength(2)
      })

      it('reordena las fotos y suma una suelta', async () => {
        const a = await fotoSuelta(estado.db, 1)
        const b = await fotoSuelta(estado.db, 2)
        const nueva = await fotoSuelta(estado.db, 3)
        const o = await obraDePrueba(estado.db, { fotoIds: [a.id, b.id] })
        await acciones.guardarObra(o.id, await formulario({ fotoIds: [nueva.id, b.id, a.id] }))
        expect((await buscarPorId(estado.db, o.id))?.fotos.map((x) => x.id)).toEqual([nueva.id, b.id, a.id])
      })

      it('una obra que no existe responde datos sin crear nada', async () => {
        const r = await acciones.guardarObra(UUID_AJENO, await formulario())
        expect(r).toMatchObject({ ok: false, motivo: 'datos' })
        expect(await cantidadDeObras()).toBe(0)
      })
    })
  })
})

async function imagen(formato: 'jpeg' | 'png' | 'webp' = 'jpeg', lado = 300): Promise<Buffer> {
  const base = sharp({ create: { width: lado, height: lado, channels: 3, background: '#2a9fb0' } })
  return base[formato]().toBuffer()
}

function peticion(partes: Record<string, Blob | string>, cabeceras: Record<string, string> = {}): Request {
  const cuerpo = new FormData()
  for (const [k, v] of Object.entries(partes)) cuerpo.append(k, v)
  return new Request('http://localhost/panel/fotos', { method: 'POST', body: cuerpo, headers: cabeceras })
}

const archivo = (datos: Buffer, tipo = 'image/jpeg') => new File([new Uint8Array(datos)], 'foto.jpg', { type: tipo })
const cantidadDeFotos = async () => (await estado.db.select().from(fotos)).length

describe('POST /panel/fotos', () => {
  usarEntornoDeSesion()
  beforeEach(async () => {
    estado.db = await crearDbDePrueba()
    estado.cookies.clear()
    estado.archivos.clear()
    estado.borrados.length = 0
    estado.despues.length = 0
    estado.fallaElAlmacen = false
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('sin sesión responde 401 y no guarda nada', async () => {
    const r = await POST(peticion({ foto: archivo(await imagen()) }))
    expect(r.status).toBe(401)
    expect(await cantidadDeFotos()).toBe(0)
    expect(estado.archivos.size).toBe(0)
  })

  it('con la sesión cerrada después de abrirla vuelve a responder 401', async () => {
    await abrirSesion()
    await cerrarSesion()
    expect((await POST(peticion({ foto: archivo(await imagen()) }))).status).toBe(401)
  })

  it('sin sesión no lee un cuerpo enorme: responde 401 igual', async () => {
    const r = await POST(
      peticion({ foto: archivo(await imagen()) }, { 'content-length': String(50 * 1024 * 1024) }),
    )
    expect(r.status).toBe(401)
  })

  describe('con sesión', () => {
    beforeEach(async () => {
      await abrirSesion()
    })

    it.each(['jpeg', 'png', 'webp'] as const)('guarda una foto %s y responde la Foto', async (formato) => {
      const r = await POST(peticion({ foto: archivo(await imagen(formato), `image/${formato}`) }))
      expect(r.status).toBe(200)
      const foto = await r.json()
      expect(foto).toMatchObject({ ancho: 300, alto: 300 })
      expect(foto.id).toMatch(/^[0-9a-f-]{36}$/)
      expect(await cantidadDeFotos()).toBe(1)
      expect(estado.archivos.size).toBe(3)
      const [fila] = await estado.db.select().from(fotos)
      expect(fila.obraId).toBeNull()
    })

    it('una foto vertical con orientación EXIF se publica derecha', async () => {
      const jpeg = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#fff' } })
        .withMetadata({ orientation: 6 })
        .jpeg()
        .toBuffer()
      const foto = await (await POST(peticion({ foto: archivo(jpeg) }))).json()
      expect(foto).toMatchObject({ ancho: 300, alto: 400 })
    })

    it('rechaza por Content-Length mayor al límite con 413, sin guardar', async () => {
      const r = await POST(peticion({ foto: archivo(await imagen()) }, { 'content-length': String(9 * 1024 * 1024) }))
      expect(r.status).toBe(413)
      expect((await r.json()).mensaje).toMatch(/4 MB/)
      expect(await cantidadDeFotos()).toBe(0)
    })

    it('rechaza por tamaño real aunque no haya Content-Length', async () => {
      const grande = Buffer.alloc(4 * 1024 * 1024 + 1000, 7)
      const r = await POST(peticion({ foto: archivo(grande) }))
      expect(r.status).toBe(413)
      expect(await cantidadDeFotos()).toBe(0)
    })

    it('rechaza con 422 un archivo que no es una imagen aunque diga serlo', async () => {
      const r = await POST(peticion({ foto: archivo(Buffer.from('<script>alert(1)</script>'), 'image/jpeg') }))
      expect(r.status).toBe(422)
      expect((await r.json()).mensaje).toMatch(/\S/)
      expect(await cantidadDeFotos()).toBe(0)
      expect(estado.archivos.size).toBe(0)
    })

    it('rechaza con 422 una imagen de un formato no admitido', async () => {
      const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).gif().toBuffer()
      expect((await POST(peticion({ foto: archivo(gif, 'image/gif') }))).status).toBe(422)
    })

    it('rechaza con 422 una imagen truncada', async () => {
      const entera = await imagen('jpeg', 1200)
      expect((await POST(peticion({ foto: archivo(entera.subarray(0, 300)) }))).status).toBe(422)
    })

    it('rechaza con 422 si falta el campo foto o no es un archivo', async () => {
      expect((await POST(peticion({ otra: 'x' }))).status).toBe(422)
      expect((await POST(peticion({ foto: 'texto' }))).status).toBe(422)
    })

    it('rechaza con 422 un cuerpo que no es multipart', async () => {
      const r = await POST(
        new Request('http://localhost/panel/fotos', {
          method: 'POST',
          body: 'hola',
          headers: { 'content-type': 'text/plain' },
        }),
      )
      expect(r.status).toBe(422)
    })

    it('no guarda más de una foto por pedido', async () => {
      const cuerpo = new FormData()
      cuerpo.append('foto', archivo(await imagen()))
      cuerpo.append('foto', archivo(await imagen()))
      const r = await POST(new Request('http://localhost/panel/fotos', { method: 'POST', body: cuerpo }))
      expect(r.status).toBe(422)
      expect(await cantidadDeFotos()).toBe(0)
    })

    it('limpia las fotos sueltas de más de 24 horas y deja las recientes', async () => {
      const vieja = await fotoSuelta(estado.db, 1)
      const reciente = await fotoSuelta(estado.db, 2)
      const asignada = await obraDePrueba(estado.db)
      await estado.db
        .update(fotos)
        .set({ creadaEn: new Date(Date.now() - 25 * 3600 * 1000) })
        .where(eq(fotos.id, vieja.id))
      await estado.db
        .update(fotos)
        .set({ creadaEn: new Date(Date.now() - 48 * 3600 * 1000) })
        .where(eq(fotos.id, asignada.fotos[0].id))
      const r = await POST(peticion({ foto: archivo(await imagen()) }))
      expect(r.status).toBe(200)
      const ids = (await estado.db.select().from(fotos)).map((f) => f.id)
      expect(ids).not.toContain(vieja.id)
      expect(ids).toContain(reciente.id)
      expect(ids).toContain(asignada.fotos[0].id)
      expect(estado.borrados.flat()).toContain(vieja.url480)
    })

    it('si la limpieza falla, la subida igual responde bien', async () => {
      const vieja = await fotoSuelta(estado.db, 1)
      await estado.db
        .update(fotos)
        .set({ creadaEn: new Date(Date.now() - 25 * 3600 * 1000) })
        .where(eq(fotos.id, vieja.id))
      estado.fallaElAlmacen = true
      const r = await POST(peticion({ foto: archivo(await imagen()) }))
      expect(r.status).toBe(200)
    })

    it('si falla la base responde 500 con un mensaje corto y sin detalles', async () => {
      await estado.db.execute(sql`drop table fotos cascade`)
      const r = await POST(peticion({ foto: archivo(await imagen()) }))
      expect(r.status).toBe(500)
      expect(JSON.stringify(await r.json())).not.toMatch(/fotos|relation|sql/i)
      expect(estado.archivos.size).toBe(0)
    })
  })
})



