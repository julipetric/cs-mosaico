import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cargarObras,
  reducirFoto,
  validarFichas,
  verificarDestino,
  verificarFotos,
  type Ficha,
} from '@/carga/cargar'
import type { Db } from '@/db/conexion'
import { cargas, fotos, obras } from '@/db/esquema'
import { cambiarObra, eliminarObra, listarParaPanel } from '@/db/obras'
import { sql } from 'drizzle-orm'
import type { Almacen } from '@/fotos/almacen'
import { crearDbDePrueba } from '../db/ayuda'

let db: Db
let carpeta: string

beforeEach(async () => {
  db = await crearDbDePrueba()
  carpeta = await mkdtemp(join(tmpdir(), 'csmosaico-carga-'))
})

afterEach(async () => {
  await rm(carpeta, { recursive: true, force: true })
})

/** Foto JPEG de prueba en la carpeta temporal. */
async function escribirFoto(nombre: string, ancho = 300, alto = 200) {
  const datos = await sharp({
    create: { width: ancho, height: alto, channels: 3, background: '#2a9fb0' },
  })
    .jpeg()
    .toBuffer()
  await writeFile(join(carpeta, nombre), datos)
}

function ficha(cambios: Partial<Ficha> = {}): Ficha {
  return {
    slug: 'koi-turquesa',
    titulo: 'Koi turquesa',
    categoria: 'Lajas',
    descripcion: null,
    medidas: null,
    precio: null,
    destacada: false,
    fotos: ['koi.jpg'],
    ...cambios,
  }
}

/**
 * Almacén en memoria. `fallarEn` indica el número de la llamada a `guardar` que falla; las
 * llamadas se cuentan desde la creación del almacén.
 */
function almacenEnMemoria(fallarEn?: number) {
  const guardadas = new Map<string, Buffer>()
  let llamadas = 0
  const almacen: Almacen = {
    async guardar(ruta, datos) {
      llamadas++
      if (llamadas === fallarEn) throw new Error('El almacén no responde')
      const url = `/_local/${ruta}`
      guardadas.set(url, datos)
      return url
    },
    async borrar(urls) {
      for (const url of urls) guardadas.delete(url)
    },
  }
  return { almacen, guardadas }
}

/** Mensajes del error y de sus causas, uno detrás del otro. */
function cadenaDeMensajes(error: unknown): string {
  const partes: string[] = []
  for (let e: unknown = error; e instanceof Error; e = e.cause) partes.push(e.message)
  return partes.join(' | ')
}

async function contar(tabla: typeof obras | typeof cargas | typeof fotos): Promise<number> {
  return (await db.select().from(tabla)).length
}

describe('cargarObras', () => {
  it('cargar dos veces no duplica', async () => {
    await escribirFoto('koi.jpg')
    await escribirFoto('flor.jpg')
    const fichas = [
      ficha(),
      ficha({ slug: 'flor-roja', titulo: 'Flor roja', fotos: ['flor.jpg'] }),
    ]
    const { almacen } = almacenEnMemoria()

    const primera = await cargarObras(db, almacen, fichas, carpeta)
    const segunda = await cargarObras(db, almacen, fichas, carpeta)

    expect(primera).toEqual({ agregadas: ['flor-roja', 'koi-turquesa'], omitidas: [] })
    expect(segunda).toEqual({ agregadas: [], omitidas: ['koi-turquesa', 'flor-roja'] })
    expect(await contar(obras)).toBe(2)
    expect(await contar(fotos)).toBe(2)
  })

  it('no repone una obra eliminada', async () => {
    await escribirFoto('koi.jpg')
    const fichas = [ficha()]
    const { almacen } = almacenEnMemoria()
    await cargarObras(db, almacen, fichas, carpeta)
    const [obra] = await listarParaPanel(db)
    await eliminarObra(db, obra.id)

    const { agregadas, omitidas } = await cargarObras(db, almacen, fichas, carpeta)

    expect(agregadas).toEqual([])
    expect(omitidas).toEqual(['koi-turquesa'])
    expect(await contar(obras)).toBe(0)
  })

  it('no modifica una obra editada', async () => {
    await escribirFoto('koi.jpg')
    const fichas = [ficha()]
    const { almacen } = almacenEnMemoria()
    await cargarObras(db, almacen, fichas, carpeta)
    const [obra] = await listarParaPanel(db)
    await cambiarObra(db, obra.id, { precio: 45000 })

    const { agregadas } = await cargarObras(db, almacen, fichas, carpeta)

    expect(agregadas).toEqual([])
    const [despues] = await listarParaPanel(db)
    expect(despues.precio).toBe(45000)
    expect(await contar(obras)).toBe(1)
  })

  it('todas quedan por_encargo, sin precio y visibles', async () => {
    await escribirFoto('koi.jpg')
    await escribirFoto('flor.jpg')
    const fichas = [
      ficha(),
      ficha({ slug: 'flor-roja', titulo: 'Flor roja', fotos: ['flor.jpg'] }),
    ]

    await cargarObras(db, almacenEnMemoria().almacen, fichas, carpeta)

    const cargadas = await listarParaPanel(db)
    expect(cargadas).toHaveLength(2)
    for (const obra of cargadas) {
      expect(obra.estado).toBe('por_encargo')
      expect(obra.precio).toBeNull()
      expect(obra.visible).toBe(true)
    }
  })

  it('una foto faltante aborta antes de escribir y la nombra', async () => {
    await escribirFoto('koi.jpg')
    const fichas = [
      ficha(),
      ficha({ slug: 'flor-roja', titulo: 'Flor roja', fotos: ['falta.jpg'] }),
    ]
    const { almacen, guardadas } = almacenEnMemoria()

    await expect(cargarObras(db, almacen, fichas, carpeta)).rejects.toThrow(/falta\.jpg/)

    expect(guardadas.size).toBe(0)
    expect(await contar(obras)).toBe(0)
    expect(await contar(cargas)).toBe(0)
    expect(await contar(fotos)).toBe(0)
  })

  it('la primera ficha del archivo queda primera en el listado', async () => {
    await escribirFoto('koi.jpg')
    await escribirFoto('flor.jpg')
    const fichas = [
      ficha(),
      ficha({ slug: 'flor-roja', titulo: 'Flor roja', fotos: ['flor.jpg'] }),
    ]

    await cargarObras(db, almacenEnMemoria().almacen, fichas, carpeta)

    const orden = (await listarParaPanel(db)).map((o) => o.slug)
    expect(orden).toEqual(['koi-turquesa', 'flor-roja'])
  })

  it('si una obra falla a mitad, borra sus fotos ya guardadas y al volver a cargar sigue con las demás', async () => {
    await escribirFoto('a.jpg')
    await escribirFoto('b1.jpg')
    await escribirFoto('b2.jpg')
    await escribirFoto('c.jpg')
    const fichas = [
      ficha({ slug: 'a', titulo: 'A', fotos: ['a.jpg'] }),
      ficha({ slug: 'b', titulo: 'B', fotos: ['b1.jpg', 'b2.jpg'] }),
      ficha({ slug: 'c', titulo: 'C', fotos: ['c.jpg'] }),
    ]
    // Con orden inverso, c se carga primero (3 guardados), luego b: su primera foto
    // guarda 3 más y la segunda falla en la llamada 7.
    const { almacen, guardadas } = almacenEnMemoria(7)

    await expect(cargarObras(db, almacen, fichas, carpeta)).rejects.toThrow()

    expect(guardadas.size).toBe(3)
    expect(await contar(fotos)).toBe(1)
    expect((await listarParaPanel(db)).map((o) => o.slug)).toEqual(['c'])

    const segundo = almacenEnMemoria()
    const { agregadas, omitidas } = await cargarObras(db, segundo.almacen, fichas, carpeta)

    expect(agregadas).toEqual(['b', 'a'])
    expect(omitidas).toEqual(['c'])
    expect(await contar(obras)).toBe(3)
  })
  it('guarda el precio de la ficha', async () => {
    await escribirFoto('koi.jpg')

    await cargarObras(db, almacenEnMemoria().almacen, [ficha({ precio: 45000 })], carpeta)

    const [obra] = await listarParaPanel(db)
    expect(obra.precio).toBe(45000)
  })

  it('guarda el ambiente de la ficha; sin él queda sin definir', async () => {
    await escribirFoto('koi.jpg')
    const fichas = [ficha({ slug: 'a', ambiente: 'exterior' }), ficha({ slug: 'b', titulo: 'B' })]

    await cargarObras(db, almacenEnMemoria().almacen, fichas, carpeta)

    const obras = await listarParaPanel(db)
    expect(Object.fromEntries(obras.map((o) => [o.titulo, o.ambiente]))).toEqual({
      'Koi turquesa': 'exterior',
      B: null,
    })
  })

  it('si registrar la carga falla, borra la obra, sus filas y sus archivos, y el error llega', async () => {
    await escribirFoto('koi.jpg')
    await db.execute(
      sql.raw(`
        create function fallar_carga() returns trigger as $$
        begin raise exception 'cargas no disponible'; end;
        $$ language plpgsql
      `),
    )
    await db.execute(
      sql.raw(
        'create trigger fallar_carga before insert on cargas for each row execute function fallar_carga()',
      ),
    )
    const { almacen, guardadas } = almacenEnMemoria()

    const error = await cargarObras(db, almacen, [ficha()], carpeta).then(
      () => null,
      (e: unknown) => e,
    )
    expect(error).toBeInstanceOf(Error)
    // Drizzle envuelve el fallo de la base: el motivo viaja en la causa.
    expect(cadenaDeMensajes(error)).toContain('cargas no disponible')

    expect(await contar(obras)).toBe(0)
    expect(await contar(fotos)).toBe(0)
    expect(await contar(cargas)).toBe(0)
    expect(guardadas.size).toBe(0)
  })

  it('la obra y su registro de carga son una sola transacción: no hace falta borrar nada', async () => {
    await escribirFoto('koi.jpg')
    await db.execute(
      sql.raw(`
        create function fallar_carga() returns trigger as $$
        begin raise exception 'cargas no disponible'; end;
        $$ language plpgsql
      `),
    )
    await db.execute(
      sql.raw(
        'create trigger fallar_carga before insert on cargas for each row execute function fallar_carga()',
      ),
    )
    await db.execute(
      sql.raw(`
        create function fallar_borrado() returns trigger as $$
        begin raise exception 'borrado no disponible'; end;
        $$ language plpgsql
      `),
    )
    await db.execute(
      sql.raw(
        'create trigger fallar_borrado before delete on obras for each row execute function fallar_borrado()',
      ),
    )
    const { almacen } = almacenEnMemoria()

    const error = await cargarObras(db, almacen, [ficha()], carpeta).then(
      () => null,
      (e: unknown) => e,
    )
    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(AggregateError)
    expect(await contar(obras)).toBe(0)
    expect(await contar(cargas)).toBe(0)
  })
})

describe('validarFichas', () => {
  it('rechaza campos desconocidos', () => {
    expect(() => validarFichas([{ ...ficha(), precioLista: 1 }])).toThrow()
  })

  it('rechaza slugs repetidos', () => {
    expect(() => validarFichas([ficha(), ficha()])).toThrow(/koi-turquesa/)
  })

  it('exige entre una y cuatro fotos', () => {
    expect(() => validarFichas([ficha({ fotos: [] })])).toThrow()
    expect(() => validarFichas([ficha({ fotos: ['a', 'b', 'c', 'd', 'e'] })])).toThrow()
    expect(() => validarFichas([ficha({ fotos: ['a', 'b', 'c', 'd'] })])).not.toThrow()
  })

  it('el precio es opcional y, si está, son pesos enteros de 1 a 999.999.999', () => {
    const sinPrecio: Record<string, unknown> = { ...ficha() }
    delete sinPrecio.precio
    expect(validarFichas([sinPrecio])[0].precio).toBeNull()
    expect(validarFichas([ficha({ precio: 999999999 })])[0].precio).toBe(999999999)
    expect(() => validarFichas([ficha({ precio: 0 })])).toThrow(/precio/)
    expect(() => validarFichas([ficha({ precio: 1000000000 })])).toThrow(/precio/)
    expect(() => validarFichas([ficha({ precio: 45.5 })])).toThrow(/precio/)
  })
})

describe('verificarFotos', () => {
  it('nombra cada foto que falta', async () => {
    await escribirFoto('koi.jpg')

    await expect(
      verificarFotos([ficha({ fotos: ['koi.jpg', 'falta.jpg'] })], carpeta),
    ).rejects.toThrow(/falta\.jpg/)
    await expect(verificarFotos([ficha()], carpeta)).resolves.toBeUndefined()
  })
})

describe('verificarDestino', () => {
  it('sin variables es local', () => {
    expect(verificarDestino({})).toBe('local')
  })

  it('con las dos variables es remoto', () => {
    expect(verificarDestino({ DATABASE_URL: 'postgres://x', BLOB_READ_WRITE_TOKEN: 't' })).toBe(
      'remoto',
    )
  })

  it('con sólo DATABASE_URL se niega y nombra BLOB_READ_WRITE_TOKEN', () => {
    expect(() => verificarDestino({ DATABASE_URL: 'postgres://x' })).toThrow(
      /BLOB_READ_WRITE_TOKEN/,
    )
  })

  it('con sólo BLOB_READ_WRITE_TOKEN se niega y nombra DATABASE_URL', () => {
    expect(() => verificarDestino({ BLOB_READ_WRITE_TOKEN: 't' })).toThrow(/DATABASE_URL/)
  })
})

describe('reducirFoto', () => {
  it('reduce el lado mayor a 2000 px y endereza según EXIF', async () => {
    const entrada = await sharp({
      create: { width: 3000, height: 2000, channels: 3, background: '#f3a53c' },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer()

    const salida = await reducirFoto(entrada)

    const metadatos = await sharp(salida).metadata()
    expect(metadatos.format).toBe('jpeg')
    expect(metadatos.width).toBe(1333)
    expect(metadatos.height).toBe(2000)
    expect(metadatos.exif).toBeUndefined()
  })

  it('no agranda una foto chica', async () => {
    const entrada = await sharp({
      create: { width: 300, height: 200, channels: 3, background: '#f3a53c' },
    })
      .jpeg()
      .toBuffer()

    const metadatos = await sharp(await reducirFoto(entrada)).metadata()

    expect(metadatos.width).toBe(300)
    expect(metadatos.height).toBe(200)
  })
})
