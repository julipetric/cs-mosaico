import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  like,
  lt,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import { crearSlug } from '@/dominio/slug'
import { normalizarStock, type Categoria, type Foto, type Obra } from '@/dominio/obra'
import type { Db } from './conexion'
import { categorias, fotos, obras } from './esquema'

export interface DatosObra {
  titulo: string
  categoriaId: string
  /**
   * Nombre de una categoría a crear junto con la obra, en la misma transacción. Si viene, manda
   * sobre `categoriaId`; una categoría existente con el mismo slug se reutiliza.
   */
  categoriaNueva?: string
  descripcion: string | null
  medidas: string | null
  tiempoEncargo: string | null
  ambiente: Obra['ambiente']
  precio: number | null
  estado: Obra['estado']
  stock: number | null
  destacada: boolean
  visible: boolean
  /** Fotos de la obra en orden: la primera es la principal. */
  fotoIds: string[]
}

/** La obra pedida no existe, o su id no tiene forma de id. */
export class ObraInexistente extends Error {
  constructor(id: string) {
    super(`No existe la obra ${id}`)
    this.name = 'ObraInexistente'
  }
}

/** `fotoIds` incluye una foto que no existe, está repetida o ya pertenece a otra obra. */
export class FotoInvalida extends Error {
  constructor(
    motivo: string,
    /** Ids de las fotos que no se pueden usar, cuando se conocen. */
    readonly ids: string[] = [],
  ) {
    super(`Las fotos de la obra no son válidas: ${motivo}`)
    this.name = 'FotoInvalida'
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG_BASE_SIN_TITULO = 'obra'
const INTENTOS_DE_SLUG = 25

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
type Ejecutor = Db | Tx

/** Orden de las listas públicas: destacadas, luego no vendidas, luego vendidas; más nuevas primero. */
export const ORDEN_PUBLICO = [
  desc(obras.destacada),
  asc(sql`(${obras.estado} = 'vendida')`),
  desc(obras.creadaEn),
  desc(obras.id),
]

function filaAFoto(f: typeof fotos.$inferSelect): Foto {
  return {
    id: f.id,
    orden: f.orden,
    ancho: f.ancho,
    alto: f.alto,
    url480: f.url480,
    url960: f.url960,
    url1800: f.url1800,
    alt: f.alt,
  }
}

function filaACategoria(c: typeof categorias.$inferSelect): Categoria {
  return {
    id: c.id,
    nombre: c.nombre,
    slug: c.slug,
    descripcion: c.descripcion,
    medidas: c.medidas,
    tiempoEncargo: c.tiempoEncargo,
  }
}

/** Obras con su categoría y sus fotos ordenadas, según el filtro y el orden dados. */
export async function cargarObras(
  db: Ejecutor,
  opciones: { donde?: SQL; orden: SQL[]; limite?: number },
): Promise<Obra[]> {
  const consulta = db
    .select({ obra: obras, categoria: categorias })
    .from(obras)
    .innerJoin(categorias, eq(categorias.id, obras.categoriaId))
    .where(opciones.donde)
    .orderBy(...opciones.orden)
  const filas = await (opciones.limite === undefined ? consulta : consulta.limit(opciones.limite))
  if (filas.length === 0) return []

  const fotosDeObras = await db
    .select()
    .from(fotos)
    .where(
      inArray(
        fotos.obraId,
        filas.map((f) => f.obra.id),
      ),
    )
    .orderBy(asc(fotos.orden), asc(fotos.creadaEn))
  const porObra = new Map<string, Foto[]>()
  for (const f of fotosDeObras) {
    const lista = porObra.get(f.obraId!) ?? []
    lista.push(filaAFoto(f))
    porObra.set(f.obraId!, lista)
  }

  return filas.map(({ obra, categoria }) => ({
    id: obra.id,
    slug: obra.slug,
    titulo: obra.titulo,
    categoria: filaACategoria(categoria),
    descripcion: obra.descripcion,
    medidas: obra.medidas,
    tiempoEncargo: obra.tiempoEncargo,
    ambiente: obra.ambiente,
    precio: obra.precio,
    estado: obra.estado,
    stock: obra.stock,
    destacada: obra.destacada,
    visible: obra.visible,
    creadaEn: obra.creadaEn,
    fotos: porObra.get(obra.id) ?? [],
  }))
}

async function obraPorId(db: Ejecutor, id: string): Promise<Obra | null> {
  if (!UUID.test(id)) return null
  const [obra] = await cargarObras(db, { donde: eq(obras.id, id), orden: [asc(obras.id)] })
  return obra ?? null
}

async function exigirObra(db: Ejecutor, id: string): Promise<Obra> {
  const obra = await obraPorId(db, id)
  if (!obra) throw new ObraInexistente(id)
  return obra
}

/** Viola una restricción de unicidad; el controlador la deja en `code` o en su `cause`. */
function esViolacionDeUnicidad(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined; e; ) {
    if (e.code === '23505') return true
    e = e.cause as typeof e
  }
  return false
}

/** Viola una clave foránea: la fila referenciada ya no se puede borrar. */
function esViolacionDeClaveForanea(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined; e; ) {
    if (e.code === '23503') return true
    e = e.cause as typeof e
  }
  return false
}

/** Primer slug libre: `base`, `base-2`, `base-3`... */
async function slugLibre(db: Ejecutor, base: string): Promise<string> {
  const filas = await db
    .select({ slug: obras.slug })
    .from(obras)
    .where(or(eq(obras.slug, base), like(obras.slug, `${base}-%`)))
  const usados = new Set(filas.map((f) => f.slug))
  if (!usados.has(base)) return base
  for (let n = 2; ; n++) if (!usados.has(`${base}-${n}`)) return `${base}-${n}`
}

/**
 * Las fotos de una obra son las listadas, cada una una sola vez, y sin obra o ya de esta.
 * Quita las que la obra tenía y ya no figuran, y devuelve las quitadas.
 */
async function asignarFotos(tx: Tx, obraId: string, fotoIds: string[]): Promise<Foto[]> {
  if (new Set(fotoIds).size !== fotoIds.length) throw new FotoInvalida('hay fotos repetidas')
  const malFormadas = fotoIds.filter((id) => !UUID.test(id))
  if (malFormadas.length > 0) throw new FotoInvalida('hay una foto inexistente', malFormadas)

  if (fotoIds.length > 0) {
    // Las filas elegidas quedan bloqueadas hasta el final de la transacción: dos guardados
    // simultáneos con la misma foto suelta no la toman los dos, el segundo la ve ya asignada.
    // El orden por id hace que ambos las bloqueen en la misma secuencia.
    const existentes = await tx
      .select()
      .from(fotos)
      .where(inArray(fotos.id, fotoIds))
      .orderBy(fotos.id)
      .for('update')
    const halladas = new Set(existentes.map((f) => f.id))
    const faltantes = fotoIds.filter((id) => !halladas.has(id))
    if (faltantes.length > 0) throw new FotoInvalida('hay una foto inexistente', faltantes)
    const ajenas = existentes.filter((f) => f.obraId !== null && f.obraId !== obraId).map((f) => f.id)
    if (ajenas.length > 0) throw new FotoInvalida('hay una foto de otra obra', ajenas)
  }

  const sobrantes = await tx
    .select()
    .from(fotos)
    .where(
      fotoIds.length === 0
        ? eq(fotos.obraId, obraId)
        : and(eq(fotos.obraId, obraId), sql`${fotos.id} not in ${fotoIds}`),
    )
  if (sobrantes.length > 0) {
    await tx.delete(fotos).where(
      inArray(
        fotos.id,
        sobrantes.map((f) => f.id),
      ),
    )
  }

  for (const [orden, id] of fotoIds.entries()) {
    await tx.update(fotos).set({ obraId, orden }).where(eq(fotos.id, id))
  }
  return sobrantes.map(filaAFoto)
}

async function categoriaDe(tx: Tx, d: DatosObra): Promise<string> {
  return d.categoriaNueva === undefined ? d.categoriaId : (await crearCategoria(tx, d.categoriaNueva)).id
}

export async function crearObra(db: Db, d: DatosObra): Promise<Obra> {
  const base = crearSlug(d.titulo) || SLUG_BASE_SIN_TITULO
  for (let intento = 0; intento < INTENTOS_DE_SLUG; intento++) {
    try {
      const id = await db.transaction(async (tx) => {
        const [creada] = await tx
          .insert(obras)
          .values({
            slug: await slugLibre(tx, base),
            titulo: d.titulo,
            categoriaId: await categoriaDe(tx, d),
            descripcion: d.descripcion,
            medidas: d.medidas,
            tiempoEncargo: d.tiempoEncargo,
            ambiente: d.ambiente,
            precio: d.precio,
            estado: d.estado,
            stock: normalizarStock(d.estado, d.stock),
            destacada: d.destacada,
            visible: d.visible,
          })
          .returning({ id: obras.id })
        await asignarFotos(tx, creada.id, d.fotoIds)
        return creada.id
      })
      return await exigirObra(db, id)
    } catch (error) {
      // Dos altas simultáneas con el mismo título eligen el mismo slug; la restricción
      // única deja pasar una y la otra reintenta con el siguiente libre.
      if (!esViolacionDeUnicidad(error)) throw error
    }
  }
  throw new Error(`No se pudo asignar un enlace único a «${d.titulo}»`)
}

export async function editarObra(
  db: Db,
  id: string,
  d: DatosObra,
): Promise<{ obra: Obra; fotosQuitadas: Foto[] }> {
  if (!UUID.test(id)) throw new ObraInexistente(id)
  const fotosQuitadas = await db.transaction(async (tx) => {
    const [fila] = await tx.select({ id: obras.id }).from(obras).where(eq(obras.id, id)).for('update')
    if (!fila) throw new ObraInexistente(id)
    const quitadas = await asignarFotos(tx, id, d.fotoIds)
    await tx
      .update(obras)
      .set({
        titulo: d.titulo,
        categoriaId: await categoriaDe(tx, d),
        descripcion: d.descripcion,
        medidas: d.medidas,
        tiempoEncargo: d.tiempoEncargo,
        ambiente: d.ambiente,
        precio: d.precio,
        estado: d.estado,
        stock: normalizarStock(d.estado, d.stock),
        destacada: d.destacada,
        visible: d.visible,
      })
      .where(eq(obras.id, id))
    return quitadas
  })
  return { obra: await exigirObra(db, id), fotosQuitadas }
}

/** Cambios rápidos de la lista del panel. El stock sigue al estado. */
export async function cambiarObra(
  db: Db,
  id: string,
  c: Partial<Pick<Obra, 'precio' | 'estado' | 'visible'>>,
): Promise<Obra> {
  if (!UUID.test(id)) throw new ObraInexistente(id)
  await db.transaction(async (tx) => {
    const [actual] = await tx.select().from(obras).where(eq(obras.id, id)).for('update')
    if (!actual) throw new ObraInexistente(id)
    const estado = c.estado ?? actual.estado
    await tx
      .update(obras)
      .set({
        precio: c.precio,
        visible: c.visible,
        estado,
        stock: normalizarStock(estado, actual.stock),
      })
      .where(eq(obras.id, id))
  })
  return exigirObra(db, id)
}

/**
 * Descuenta una pieza con un único UPDATE condicionado a que la obra esté disponible: de dos
 * ventas simultáneas, la segunda ya no encuentra una obra disponible y no cambia nada.
 * Aplica la misma regla que `venderUna`.
 */
export async function registrarVenta(db: Db, id: string): Promise<Obra> {
  if (!UUID.test(id)) throw new ObraInexistente(id)
  const sinStock = sql`coalesce(${obras.stock}, 1) - 1 < 1`
  await db
    .update(obras)
    .set({
      estado: sql`case when ${sinStock} then 'vendida' else ${obras.estado} end`,
      stock: sql`case when ${sinStock} then null else ${obras.stock} - 1 end`,
    })
    .where(and(eq(obras.id, id), eq(obras.estado, 'disponible')))
  return exigirObra(db, id)
}

/** Borra la obra y devuelve sus fotos para que el llamador las quite del almacén. */
export async function eliminarObra(db: Db, id: string): Promise<Foto[]> {
  if (!UUID.test(id)) throw new ObraInexistente(id)
  return db.transaction(async (tx) => {
    const obra = await exigirObra(tx, id)
    await tx.delete(obras).where(eq(obras.id, id))
    return obra.fotos
  })
}

export function listarParaPanel(db: Db): Promise<Obra[]> {
  return cargarObras(db, { orden: [desc(obras.creadaEn), desc(obras.id)] })
}

export function buscarPorId(db: Db, id: string): Promise<Obra | null> {
  return obraPorId(db, id)
}

export async function listarCategorias(db: Db): Promise<Categoria[]> {
  const filas = await db.select().from(categorias).orderBy(asc(categorias.orden))
  return filas.map(filaACategoria)
}

/** Una categoría es la misma si su slug coincide; si ya existe, se devuelve esa. */
export async function crearCategoria(db: Ejecutor, nombre: string): Promise<Categoria> {
  const limpio = nombre.trim()
  if (limpio === '') throw new Error('La categoría necesita un nombre')
  const slug = crearSlug(limpio) || 'categoria'
  await db.insert(categorias).values({ nombre: limpio, slug }).onConflictDoNothing()
  const [fila] = await db.select().from(categorias).where(eq(categorias.slug, slug))
  return filaACategoria(fila)
}

/** La categoría pedida no existe, o su id no tiene forma de id. */
export class CategoriaInexistente extends Error {
  constructor(id: string) {
    super(`No existe la categoría ${id}`)
    this.name = 'CategoriaInexistente'
  }
}

/** El nombre da el mismo slug que otra categoría; `existente` es esa otra. */
export class CategoriaDuplicada extends Error {
  constructor(readonly existente: Categoria) {
    super(`Ya existe la categoría ${existente.nombre}`)
    this.name = 'CategoriaDuplicada'
  }
}

/** La categoría tiene obras, visibles u ocultas, y no se puede borrar. */
export class CategoriaConObras extends Error {
  constructor(readonly cantidad: number) {
    super(`La categoría tiene ${cantidad} obras`)
    this.name = 'CategoriaConObras'
  }
}

/** El nombre es vacío o no tiene ninguna letra ni número, así que no da un slug. */
export class NombreDeCategoriaInvalido extends Error {
  constructor() {
    super('El nombre de la categoría necesita al menos una letra o un número')
    this.name = 'NombreDeCategoriaInvalido'
  }
}

function slugDeCategoria(nombre: string): { limpio: string; slug: string } {
  const limpio = nombre.trim()
  const slug = crearSlug(limpio)
  if (slug === '') throw new NombreDeCategoriaInvalido()
  return { limpio, slug }
}

async function categoriaPorSlug(db: Ejecutor, slug: string): Promise<Categoria> {
  const [fila] = await db.select().from(categorias).where(eq(categorias.slug, slug))
  return filaACategoria(fila)
}

/**
 * Agrega una categoría al final de la lista. La identidad es el slug, así que un nombre que
 * sólo difiere en mayúsculas o tildes de uno existente lanza `CategoriaDuplicada`; la
 * restricción única decide cuando dos altas llegan a la vez.
 */
export async function agregarCategoria(db: Db, nombre: string): Promise<Categoria> {
  const { limpio, slug } = slugDeCategoria(nombre)
  const [creada] = await db
    .insert(categorias)
    .values({ nombre: limpio, slug })
    .onConflictDoNothing()
    .returning()
  if (!creada) throw new CategoriaDuplicada(await categoriaPorSlug(db, slug))
  return filaACategoria(creada)
}

/**
 * Guarda nombre y detalles de la categoría; el slug sigue al nombre. Sus obras la acompañan
 * porque la referencian por id, y conserva su posición en la lista. Un slug ocupado por otra
 * categoría lo rechaza la restricción única, también cuando dos cambios de nombre coinciden.
 */
export async function editarCategoria(
  db: Db,
  id: string,
  d: Pick<Categoria, 'nombre' | 'descripcion' | 'medidas' | 'tiempoEncargo'>,
): Promise<Categoria> {
  if (!UUID.test(id)) throw new CategoriaInexistente(id)
  const { limpio, slug } = slugDeCategoria(d.nombre)
  try {
    const [fila] = await db
      .update(categorias)
      .set({
        nombre: limpio,
        slug,
        descripcion: d.descripcion,
        medidas: d.medidas,
        tiempoEncargo: d.tiempoEncargo,
      })
      .where(eq(categorias.id, id))
      .returning()
    if (!fila) throw new CategoriaInexistente(id)
    return filaACategoria(fila)
  } catch (error) {
    if (!esViolacionDeUnicidad(error)) throw error
    throw new CategoriaDuplicada(await categoriaPorSlug(db, slug))
  }
}

/**
 * Borra una categoría sin obras. El DELETE sólo alcanza a la fila si ninguna obra la usa y la
 * clave foránea rechaza el borrado si una obra se guarda en el mismo instante, así una obra
 * nunca queda sin categoría.
 */
export async function eliminarCategoria(db: Db, id: string): Promise<void> {
  if (!UUID.test(id)) throw new CategoriaInexistente(id)
  let borradas: { id: string }[]
  try {
    borradas = await db
      .delete(categorias)
      .where(
        and(
          eq(categorias.id, id),
          sql`not exists (select 1 from ${obras} where ${obras.categoriaId} = ${categorias.id})`,
        ),
      )
      .returning({ id: categorias.id })
  } catch (error) {
    if (!esViolacionDeClaveForanea(error)) throw error
    borradas = []
  }
  if (borradas.length > 0) return
  const [{ total }] = await db
    .select({ total: count() })
    .from(obras)
    .where(eq(obras.categoriaId, id))
  if (total > 0) throw new CategoriaConObras(total)
  throw new CategoriaInexistente(id)
}

/** Obras de cada categoría, ocultas incluidas, por id de categoría; las vacías valen 0. */
export async function contarObrasPorCategoria(db: Db): Promise<Record<string, number>> {
  const filas = await db
    .select({ id: categorias.id, total: count(obras.id) })
    .from(categorias)
    .leftJoin(obras, eq(obras.categoriaId, categorias.id))
    .groupBy(categorias.id)
  return Object.fromEntries(filas.map((f) => [f.id, f.total]))
}

/** Fotos subidas que nunca se asociaron a una obra. */
export async function agregarFoto(db: Db, f: Omit<Foto, 'id' | 'orden' | 'alt'>): Promise<Foto> {
  const [fila] = await db.insert(fotos).values(f).returning()
  return filaAFoto(fila)
}

/** Borra las fotos sin obra anteriores a la fecha y las devuelve para quitarlas del almacén. */
export async function quitarFotosSueltas(db: Db, antesDe: Date): Promise<Foto[]> {
  const filas = await db
    .delete(fotos)
    .where(and(isNull(fotos.obraId), lt(fotos.creadaEn, antesDe)))
    .returning()
  return filas.map(filaAFoto)
}
