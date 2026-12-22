import { cacheLife, cacheTag } from 'next/cache'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { siguientesEnCirculo, type Ambiente, type Categoria, type Obra } from '@/dominio/obra'
import { esSlugValido } from '@/dominio/slug'
import { obtenerDb, type Db } from './conexion'
import { categorias, obras } from './esquema'
import { ORDEN_PUBLICO, cargarObras } from './obras'

/** Etiqueta de las páginas públicas; el panel la invalida con `updateTag` al guardar. */
export const ETIQUETA_OBRAS = 'obras'

const MAXIMO_DESTACADAS = 9
const MAXIMO_PARECIDAS = 4

// Consultas sobre una conexión dada: las cacheadas de más abajo las envuelven.

/** Las 9 destacadas visibles más nuevas, sea cual sea su estado. */
export function obrasDestacadasEn(db: Db): Promise<Obra[]> {
  return cargarObras(db, {
    donde: and(eq(obras.visible, true), eq(obras.destacada, true)),
    orden: [desc(obras.creadaEn), desc(obras.id)],
    limite: MAXIMO_DESTACADAS,
  })
}

/** Ambientes por los que se filtra: las obras `ambos` entran en los dos. */
type FiltroAmbiente = Exclude<Ambiente, 'ambos'>

/** `categoria` es el slug de la categoría. */
export function obrasVisiblesEn(
  db: Db,
  categoria?: string,
  ambiente?: FiltroAmbiente,
): Promise<Obra[]> {
  return cargarObras(db, {
    donde: and(
      eq(obras.visible, true),
      categoria === undefined ? undefined : eq(categorias.slug, categoria),
      ambiente === undefined ? undefined : inArray(obras.ambiente, [ambiente, 'ambos']),
    ),
    orden: ORDEN_PUBLICO,
  })
}

export async function obraPorSlugEn(db: Db, slug: string): Promise<Obra | null> {
  const [obra] = await cargarObras(db, {
    donde: and(eq(obras.visible, true), eq(obras.slug, slug)),
    orden: ORDEN_PUBLICO,
    limite: 1,
  })
  return obra ?? null
}

/** Las 4 obras visibles que siguen a la obra en su categoría, recorrida en círculo. */
export async function obrasParecidasEn(
  db: Db,
  obra: { id: string; categoria: { id: string } },
): Promise<Obra[]> {
  const deLaCategoria = await cargarObras(db, {
    donde: and(eq(obras.visible, true), eq(obras.categoriaId, obra.categoria.id)),
    orden: ORDEN_PUBLICO,
  })
  return siguientesEnCirculo(deLaCategoria, obra.id, MAXIMO_PARECIDAS)
}

/** Sólo las categorías con al menos una obra visible. */
export async function categoriasConObrasEn(db: Db): Promise<Categoria[]> {
  const filas = await db
    .select({
      id: categorias.id,
      nombre: categorias.nombre,
      slug: categorias.slug,
      descripcion: categorias.descripcion,
      medidas: categorias.medidas,
      tiempoEncargo: categorias.tiempoEncargo,
    })
    .from(categorias)
    .where(
      sql`exists (select 1 from ${obras} where ${obras.categoriaId} = ${categorias.id} and ${obras.visible})`,
    )
    .orderBy(asc(categorias.orden))
  return filas
}

// Las funciones cacheadas usan `'use cache: remote'`: la caché es compartida por todas las
// instancias, así que `updateTag` invalida el mismo valor que lee cada una, también en las
// páginas que se resuelven al pedirlas. `cacheLife` acota la vida de cada entrada: se
// revalida a la hora aunque nadie invalide la etiqueta, y dura hasta 30 días, de modo que las
// páginas públicas se siguen sirviendo si la base no responde.
//
// Los valores cacheados se serializan: `creadaEn` viaja como texto ISO y se reconstruye
// como Date al salir, para que quien consulta reciba siempre el tipo `Obra`.

type ObraSerializada = Omit<Obra, 'creadaEn'> & { creadaEn: string }

export function serializarObra(o: Obra): ObraSerializada {
  return { ...o, creadaEn: o.creadaEn.toISOString() }
}

export function deserializarObra(o: ObraSerializada): Obra {
  return { ...o, creadaEn: new Date(o.creadaEn) }
}

async function destacadasCacheadas(): Promise<ObraSerializada[]> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  return (await obrasDestacadasEn(await obtenerDb())).map(serializarObra)
}

async function visiblesCacheadas(
  categoria?: string,
  ambiente?: FiltroAmbiente,
): Promise<ObraSerializada[]> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  return (await obrasVisiblesEn(await obtenerDb(), categoria, ambiente)).map(serializarObra)
}

async function porSlugCacheada(slug: string): Promise<ObraSerializada | null> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  const obra = await obraPorSlugEn(await obtenerDb(), slug)
  return obra && serializarObra(obra)
}

async function parecidasCacheadas(id: string, categoriaId: string): Promise<ObraSerializada[]> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  const db = await obtenerDb()
  return (await obrasParecidasEn(db, { id, categoria: { id: categoriaId } })).map(serializarObra)
}

async function categoriasCacheadas(): Promise<Categoria[]> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  return categoriasConObrasEn(await obtenerDb())
}

export async function obrasDestacadas(): Promise<Obra[]> {
  return (await destacadasCacheadas()).map(deserializarObra)
}

/** `categoria` es el slug de la categoría. */
export async function obrasVisibles(
  categoria?: string,
  ambiente?: FiltroAmbiente,
): Promise<Obra[]> {
  if (categoria !== undefined && !esSlugValido(categoria)) return []
  return (await visiblesCacheadas(categoria, ambiente)).map(deserializarObra)
}

export async function obraPorSlug(slug: string): Promise<Obra | null> {
  if (!esSlugValido(slug)) return null
  const obra = await porSlugCacheada(slug)
  return obra && deserializarObra(obra)
}

export async function obrasParecidas(o: Obra): Promise<Obra[]> {
  return (await parecidasCacheadas(o.id, o.categoria.id)).map(deserializarObra)
}

export function categoriasConObras(): Promise<Categoria[]> {
  return categoriasCacheadas()
}
