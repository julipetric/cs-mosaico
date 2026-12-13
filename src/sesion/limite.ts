import { and, eq, gte, lt, sql } from 'drizzle-orm'
import type { Db } from '@/db/conexion'
import { ingresosFallidos } from '@/db/esquema'
import { hmacConSecreto } from './cookie'

const MINUTO = 60 * 1000
const MAX_INTENTOS = 5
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

/**
 * Reserva un intento de ingreso para el origen. Devuelve false, sin registrar nada, si ya
 * hay 5 en los últimos 15 minutos; si no, lo registra y devuelve true. El conteo y el alta
 * ocurren en una transacción con un candado por origen, así que las peticiones paralelas
 * no pasan todas el control antes de que se anote alguna. También borra los registros de
 * más de 24 horas, de cualquier origen.
 *
 * Orden que debe seguir quien la llama: reservar antes de verificar la clave; si la reserva
 * es false, negar el ingreso sin verificar; si la clave es correcta, llamar `limpiarFallos`.
 * Cada intento, correcto o no, ocupa un lugar hasta que se limpia o pasan 15 minutos.
 */
export async function reservarIntento(db: Db, origen: string, ahora: Date): Promise<boolean> {
  const desde = new Date(ahora.getTime() - VENTANA_MS)
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${origen}, 0))`)
    const [{ intentos }] = await tx
      .select({ intentos: sql<number>`count(*)::int` })
      .from(ingresosFallidos)
      .where(and(eq(ingresosFallidos.origen, origen), gte(ingresosFallidos.en, desde)))
    if (intentos >= MAX_INTENTOS) return false
    await tx.insert(ingresosFallidos).values({ origen, en: ahora })
    await tx
      .delete(ingresosFallidos)
      .where(lt(ingresosFallidos.en, new Date(ahora.getTime() - RETENCION_MS)))
    return true
  })
}

/** Libera los intentos del origen tras un ingreso correcto. */
export async function limpiarFallos(db: Db, origen: string): Promise<void> {
  await db.delete(ingresosFallidos).where(eq(ingresosFallidos.origen, origen))
}
