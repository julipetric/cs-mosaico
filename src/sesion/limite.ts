import { and, eq, gte, lt, sql } from 'drizzle-orm'
import type { Db } from '@/db/conexion'
import { ingresosFallidos } from '@/db/esquema'
import { hmacConSecreto } from './cookie'

const MINUTO = 60 * 1000
export const MAX_FALLOS = 5
const VENTANA_MS = 15 * MINUTO
const RETENCION_MS = 24 * 60 * MINUTO

/**
 * Identificador del origen de un ingreso: HMAC de la IP del cliente, para que la base no
 * guarde direcciones. Toma la IP de `x-vercel-forwarded-for`, `x-real-ip` o el primer valor
 * de `x-forwarded-for`, y usa la constante 'local' si no hay ninguna.
 */
export function origenDeIngreso(cabeceras: Headers): string {
  const reenviada = cabeceras.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip =
    cabeceras.get('x-vercel-forwarded-for')?.trim() ||
    cabeceras.get('x-real-ip')?.trim() ||
    reenviada ||
    'local'
  return hmacConSecreto(ip)
}

/** Falso si el origen acumula 5 fallos en los últimos 15 minutos. */
export async function puedeIntentar(db: Db, origen: string, ahora: Date): Promise<boolean> {
  const desde = new Date(ahora.getTime() - VENTANA_MS)
  const [{ fallos }] = await db
    .select({ fallos: sql<number>`count(*)::int` })
    .from(ingresosFallidos)
    .where(and(eq(ingresosFallidos.origen, origen), gte(ingresosFallidos.en, desde)))
  return fallos < MAX_FALLOS
}

/** Registra un fallo y borra los de más de 24 horas, de cualquier origen. */
export async function anotarFallo(db: Db, origen: string, ahora: Date): Promise<void> {
  await db.insert(ingresosFallidos).values({ origen, en: ahora })
  await db
    .delete(ingresosFallidos)
    .where(lt(ingresosFallidos.en, new Date(ahora.getTime() - RETENCION_MS)))
}

/** Borra los fallos del origen tras un ingreso correcto. */
export async function limpiarFallos(db: Db, origen: string): Promise<void> {
  await db.delete(ingresosFallidos).where(eq(ingresosFallidos.origen, origen))
}
