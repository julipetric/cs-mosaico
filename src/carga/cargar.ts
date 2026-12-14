import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { inArray } from 'drizzle-orm'
import sharp from 'sharp'
import { z } from 'zod'
import type { Db } from '@/db/conexion'
import { cargas, fotos } from '@/db/esquema'
import { agregarFoto, crearCategoria, crearObra } from '@/db/obras'
import type { Foto } from '@/dominio/obra'
import type { Almacen } from '@/fotos/almacen'
import { borrarFotos, subirFoto } from '@/fotos/procesar'

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAXIMO_FOTOS = 4
const LADO_MAXIMO = 2000
const CALIDAD_JPEG = 85
/** Tope de la columna entera de precio en la base, con margen. */
const PRECIO_MAXIMO = 999_999_999

const fichaSchema = z.strictObject({
  slug: z.string().regex(SLUG),
  titulo: z.string().trim().min(1),
  categoria: z.string().trim().min(1),
  descripcion: z.string().nullable(),
  medidas: z.string().nullable(),
  // Pesos enteros. Ausente en el archivo equivale a sin precio.
  precio: z.number().int().min(1).max(PRECIO_MAXIMO).nullable().default(null),
  destacada: z.boolean(),
  // Nombres de archivo dentro de la carpeta de fotos: nunca rutas.
  fotos: z
    .array(
      z
        .string()
        .min(1)
        .refine((nombre) => !/[\\/]/.test(nombre)),
    )
    .min(1)
    .max(MAXIMO_FOTOS),
  estado: z.enum(['disponible', 'por_encargo', 'vendida']).optional(),
  ambiente: z.enum(['exterior', 'interior', 'ambos']).optional(),
})

const fichasSchema = z.array(fichaSchema).superRefine((fichas, ctx) => {
  const vistos = new Set<string>()
  fichas.forEach((ficha, indice) => {
    if (vistos.has(ficha.slug)) {
      ctx.addIssue({
        code: 'custom',
        message: `slug repetido: ${ficha.slug}`,
        path: [indice, 'slug'],
        input: ficha.slug,
      })
    }
    vistos.add(ficha.slug)
  })
})

/** Obra de la carga inicial, tal como aparece en `datos/obras.json`. */
export type Ficha = z.infer<typeof fichaSchema>

/**
 * Valida el archivo de fichas entero antes de tocar nada: campos desconocidos, slugs
 * repetidos y cantidad de fotos fuera de 1 a 4 hacen fallar la carga. El error nombra la
 * ficha y el campo.
 */
export function validarFichas(datos: unknown): Ficha[] {
  const resultado = fichasSchema.safeParse(datos, { error: z.locales.es().localeError })
  if (!resultado.success) {
    const lineas = resultado.error.issues.map((issue) => {
      const [indice, campo] = issue.path
      const ubicacion = typeof indice === 'number' ? `ficha ${indice + 1}` : 'fichas'
      const detalle = campo === undefined ? '' : ` (${String(campo)})`
      return `- ${ubicacion}${detalle}: ${issue.message}`
    })
    throw new Error(`Las fichas no son válidas:\n${lineas.join('\n')}`)
  }
  return resultado.data
}

/** Slugs de las fichas que ya se cargaron, con o sin obra vigente. */
export async function slugsCargados(db: Db): Promise<Set<string>> {
  const filas = await db.select({ slug: cargas.slug }).from(cargas)
  return new Set(filas.map((f) => f.slug))
}

async function esArchivo(ruta: string): Promise<boolean> {
  try {
    return (await stat(ruta)).isFile()
  } catch {
    return false
  }
}

/** Falla con la lista completa de fotos que no están en la carpeta. */
export async function verificarFotos(fichas: Ficha[], carpeta: string): Promise<void> {
  const faltantes: string[] = []
  for (const ficha of fichas) {
    for (const archivo of ficha.fotos) {
      if (!(await esArchivo(join(carpeta, archivo)))) {
        faltantes.push(`${archivo} (obra ${ficha.slug})`)
      }
    }
  }
  if (faltantes.length > 0) {
    throw new Error(`Faltan fotos en ${carpeta}:\n${faltantes.map((f) => `- ${f}`).join('\n')}`)
  }
}

/**
 * Dónde se escribe la carga. Sin variables es local. Con las dos es remoto. Con sólo una, la
 * combinación es errónea: una base remota con fotos en el disco local publicaría imágenes
 * rotas, así que se rechaza y el error nombra la variable que falta.
 */
export function verificarDestino(entorno: {
  DATABASE_URL?: string
  BLOB_READ_WRITE_TOKEN?: string
}): 'local' | 'remoto' {
  const base = Boolean(entorno.DATABASE_URL)
  const blob = Boolean(entorno.BLOB_READ_WRITE_TOKEN)
  if (base === blob) return base ? 'remoto' : 'local'
  const falta = base ? 'BLOB_READ_WRITE_TOKEN' : 'DATABASE_URL'
  throw new Error(
    `Falta la variable ${falta}: la base y las fotos deben apuntar ambas a servicios remotos, o ambas a local`,
  )
}

/**
 * Reduce la foto antes de subirla, para quedar debajo del límite de 4 MB de `subirFoto`:
 * endereza según EXIF, quita los metadatos, achica el lado mayor a 2000 px sin agrandar y
 * la codifica como JPEG de calidad 85. Con `failOn: 'error'` los archivos truncados fallan.
 */
export function reducirFoto(entrada: Buffer): Promise<Buffer> {
  return sharp(entrada, { failOn: 'error' })
    .rotate()
    .resize({ width: LADO_MAXIMO, height: LADO_MAXIMO, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: CALIDAD_JPEG })
    .toBuffer()
}

/** Reduce, guarda y registra una foto. Si el registro falla, borra lo guardado. */
async function subirArchivo(
  db: Db,
  almacen: Almacen,
  ruta: string,
  archivo: string,
): Promise<Foto> {
  let datos: Awaited<ReturnType<typeof subirFoto>>
  try {
    datos = await subirFoto(await reducirFoto(await readFile(ruta)), almacen)
  } catch (causa) {
    throw new Error(`No se pudo procesar la foto ${archivo}: ${mensaje(causa)}`, { cause: causa })
  }
  try {
    return await agregarFoto(db, datos)
  } catch (causa) {
    await almacen.borrar([datos.url480, datos.url960, datos.url1800]).catch(() => undefined)
    throw causa
  }
}

/** Borra las fotos sueltas que quedaron de una obra que no llegó a registrarse. */
async function deshacer(db: Db, almacen: Almacen, subidas: Foto[]): Promise<void> {
  if (subidas.length > 0) {
    await db.delete(fotos).where(
      inArray(
        fotos.id,
        subidas.map((f) => f.id),
      ),
    )
  }
  await borrarFotos(subidas, almacen)
}

/**
 * Crea una obra con sus fotos y registra su slug en `cargas`. La obra y el registro se
 * escriben en una sola transacción: una carga interrumpida no deja una obra sin registro,
 * que se duplicaría al volver a correr. Si algo falla, las fotos subidas se borran y el
 * error sigue hacia arriba.
 */
async function cargarUna(db: Db, almacen: Almacen, ficha: Ficha, carpeta: string): Promise<void> {
  const subidas: Foto[] = []
  try {
    const categoria = await crearCategoria(db, ficha.categoria)
    for (const archivo of ficha.fotos) {
      subidas.push(await subirArchivo(db, almacen, join(carpeta, archivo), archivo))
    }
    await db.transaction(async (tx) => {
      await crearObra(tx, {
        titulo: ficha.titulo,
        categoriaId: categoria.id,
        descripcion: ficha.descripcion,
        medidas: ficha.medidas,
        tiempoEncargo: null,
        ambiente: ficha.ambiente ?? null,
        precio: ficha.precio,
        estado: ficha.estado ?? 'por_encargo',
        stock: null,
        destacada: ficha.destacada,
        visible: true,
        fotoIds: subidas.map((f) => f.id),
      })
      await tx.insert(cargas).values({ slug: ficha.slug })
    })
  } catch (causa) {
    await deshacer(db, almacen, subidas).catch((limpieza) => {
      throw new AggregateError(
        [causa, limpieza],
        `No se pudo cargar «${ficha.titulo}» y tampoco deshacer lo hecho`,
      )
    })
    throw causa
  }
}

/**
 * Carga las fichas que aún no están en `cargas`. Antes de escribir valida todas las fichas y
 * comprueba que existan todas las fotos. Las pendientes se crean de la última a la primera:
 * las listas ordenan por antigüedad, así que la primera del archivo queda primera en el sitio.
 * Una obra por vez; si una falla, las anteriores quedan y volver a correr continúa con el resto.
 */
export async function cargarObras(
  db: Db,
  almacen: Almacen,
  fichas: Ficha[],
  carpeta: string,
  alCargar?: (ficha: Ficha, n: number, total: number) => void,
): Promise<{ agregadas: string[]; omitidas: string[] }> {
  const validas = validarFichas(fichas)
  await verificarFotos(validas, carpeta)

  const registradas = await slugsCargados(db)
  const omitidas = validas.filter((f) => registradas.has(f.slug)).map((f) => f.slug)
  const pendientes = validas.filter((f) => !registradas.has(f.slug)).reverse()

  const agregadas: string[] = []
  for (const [indice, ficha] of pendientes.entries()) {
    alCargar?.(ficha, indice + 1, pendientes.length)
    await cargarUna(db, almacen, ficha, carpeta)
    agregadas.push(ficha.slug)
  }
  return { agregadas, omitidas }
}

function mensaje(causa: unknown): string {
  return causa instanceof Error ? causa.message : String(causa)
}
