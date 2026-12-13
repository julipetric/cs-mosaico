import { cacheLife, cacheTag } from 'next/cache'
import { and, asc, eq, ne, sql } from 'drizzle-orm'
import type { Categoria, Obra } from '@/dominio/obra'
import { obtenerDb, type Db } from './conexion'
import { categorias, obras } from './esquema'
import { ORDEN_PUBLICO, cargarObras } from './obras'

/** Etiqueta de las páginas públicas; el panel la invalida con `updateTag` al guardar. */
export const ETIQUETA_OBRAS = 'obras'

const MAXIMO_DESTACADAS = 9
const MAXIMO_PARECIDAS = 3

// Consultas sobre una conexión dada: las cacheadas de más abajo las envuelven.

export function obrasDestacadasEn(db: Db): Promise<Obra[]> {
  return cargarObras(db, {
    donde: and(eq(obras.visible, true), eq(obras.destacada, true)),
    orden: ORDEN_PUBLICO,
    limite: MAXIMO_DESTACADAS,
  })
}

/** `categoria` es el slug de la categoría. */
export function obrasVisiblesEn(db: Db, categoria?: string): Promise<Obra[]> {
  return cargarObras(db, {
    donde: and(
      eq(obras.visible, true),
      categoria === undefined ? undefined : eq(categorias.slug, categoria),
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

/** Hasta 3 obras visibles de la misma categoría, sin la obra misma. */
export function obrasParecidasEn(
  db: Db,
  obra: { id: string; categoria: { id: string } },
): Promise<Obra[]> {
  return cargarObras(db, {
    donde: and(
      eq(obras.visible, true),
      eq(obras.categoriaId, obra.categoria.id),
      ne(obras.id, obra.id),
    ),
    orden: ORDEN_PUBLICO,
    limite: MAXIMO_PARECIDAS,
  })
}

/** Sólo las categorías con al menos una obra visible. */
export async function categoriasConObrasEn(db: Db): Promise<Categoria[]> {
  const filas = await db
    .select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug })
    .from(categorias)
    .where(
      sql`exists (select 1 from ${obras} where ${obras.categoriaId} = ${categorias.id} and ${obras.visible})`,
    )
    .orderBy(asc(categorias.orden))
  return filas
}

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
  'use cache'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife('max')
  return (await obrasDestacadasEn(await obtenerDb())).map(serializarObra)
}

async function visiblesCacheadas(categoria?: string): Promise<ObraSerializada[]> {
  'use cache'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife('max')
  return (await obrasVisiblesEn(await obtenerDb(), categoria)).map(serializarObra)
}

async function porSlugCacheada(slug: string): Promise<ObraSerializada | null> {
  'use cache'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife('max')
  const obra = await obraPorSlugEn(await obtenerDb(), slug)
  return obra && serializarObra(obra)
}

async function parecidasCacheadas(id: string, categoriaId: string): Promise<ObraSerializada[]> {
  'use cache'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife('max')
  const db = await obtenerDb()
  return (await obrasParecidasEn(db, { id, categoria: { id: categoriaId } })).map(serializarObra)
}

async function categoriasCacheadas(): Promise<Categoria[]> {
  'use cache'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife('max')
  return categoriasConObrasEn(await obtenerDb())
}

export async function obrasDestacadas(): Promise<Obra[]> {
  return (await destacadasCacheadas()).map(deserializarObra)
}

/** `categoria` es el slug de la categoría. */
export async function obrasVisibles(categoria?: string): Promise<Obra[]> {
  return (await visiblesCacheadas(categoria)).map(deserializarObra)
}

export async function obraPorSlug(slug: string): Promise<Obra | null> {
  const obra = await porSlugCacheada(slug)
  return obra && deserializarObra(obra)
}

export async function obrasParecidas(o: Obra): Promise<Obra[]> {
  return (await parecidasCacheadas(o.id, o.categoria.id)).map(deserializarObra)
}

export function categoriasConObras(): Promise<Categoria[]> {
  return categoriasCacheadas()
}
