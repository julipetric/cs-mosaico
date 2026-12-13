import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as esquema from './esquema'
import { CONEXION_MS, OCIOSA_MS, registrarErroresDelPool } from './pool'

/** Conexión que satisfacen tanto Neon (producción) como PGlite (local y pruebas). */
export type Db = PgDatabase<PgQueryResultHKT, typeof esquema>

const CARPETA_MIGRACIONES = 'drizzle'
const CARPETA_LOCAL = '.datos-locales'

/**
 * PGlite con las migraciones aplicadas. Sin carpeta, la base vive en memoria.
 * Se importa bajo demanda: en producción el módulo no se carga.
 */
export async function crearDbPglite(carpeta?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  const db = drizzle(new PGlite(carpeta), { schema: esquema })
  await migrate(db, { migrationsFolder: CARPETA_MIGRACIONES })
  return db
}

async function crearDbNeon(url: string): Promise<Db> {
  const { Pool, neonConfig } = await import('@neondatabase/serverless')
  const { drizzle } = await import('drizzle-orm/neon-serverless')
  const { default: ws } = await import('ws')
  const { attachDatabasePool } = await import('@vercel/functions')
  neonConfig.webSocketConstructor = ws
  const pool = new Pool({
    connectionString: url,
    connectionTimeoutMillis: CONEXION_MS,
    idleTimeoutMillis: OCIOSA_MS,
  })
  registrarErroresDelPool(pool)
  // Fuera de Vercel no hay contexto de función y la llamada no hace nada.
  attachDatabasePool(pool)
  return drizzle(pool, { schema: esquema })
}

const global = globalThis as typeof globalThis & { __csmosaicoDb?: Promise<Db> }

/**
 * Con DATABASE_URL usa Neon. Sin ella usa PGlite en `.datos-locales/`, salvo en Vercel,
 * donde la falta de la variable es un error de configuración. La conexión se crea en el
 * primer uso, no al importar el módulo: `next build` corre sin DATABASE_URL.
 */
export function obtenerDb(): Promise<Db> {
  if (!global.__csmosaicoDb) {
    const url = process.env.DATABASE_URL
    if (url) {
      global.__csmosaicoDb = crearDbNeon(url)
    } else if (process.env.VERCEL) {
      return Promise.reject(
        new Error('Falta la variable de entorno DATABASE_URL: en Vercel la base es obligatoria'),
      )
    } else {
      global.__csmosaicoDb = crearDbPglite(CARPETA_LOCAL)
    }
    global.__csmosaicoDb.catch(() => {
      global.__csmosaicoDb = undefined
    })
  }
  return global.__csmosaicoDb
}
