import { beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '@/db/conexion'
import { ingresosFallidos } from '@/db/esquema'
import { anotarFallo, limpiarFallos, origenDeIngreso, puedeIntentar } from '@/sesion/limite'
import { crearDbDePrueba } from '../db/ayuda'
import { usarEntornoDeSesion } from './ayuda'

const MINUTO = 60 * 1000
const AHORA = new Date('2026-12-13T12:00:00Z')
const en = (minutos: number) => new Date(AHORA.getTime() + minutos * MINUTO)

let db: Db
beforeEach(async () => {
  db = await crearDbDePrueba()
})

describe('límite de intentos', () => {
  it('tras 5 fallos en 15 minutos no se puede intentar; a los 16 minutos sí', async () => {
    for (let i = 0; i < 4; i++) await anotarFallo(db, 'a', en(i))
    expect(await puedeIntentar(db, 'a', en(4))).toBe(true)
    await anotarFallo(db, 'a', en(4))
    expect(await puedeIntentar(db, 'a', en(5))).toBe(false)
    expect(await puedeIntentar(db, 'a', en(14))).toBe(false)
    // A los 16 minutos ya no cuentan los fallos de los minutos 0 y 1.
    expect(await puedeIntentar(db, 'a', en(16))).toBe(true)
  })

  it('a los 16 minutos del último fallo no queda ninguno vigente', async () => {
    for (let i = 0; i < 5; i++) await anotarFallo(db, 'a', en(0))
    expect(await puedeIntentar(db, 'a', en(15))).toBe(false)
    expect(await puedeIntentar(db, 'a', en(16))).toBe(true)
  })

  it('otro origen no se ve afectado', async () => {
    for (let i = 0; i < 5; i++) await anotarFallo(db, 'a', en(0))
    expect(await puedeIntentar(db, 'a', en(1))).toBe(false)
    expect(await puedeIntentar(db, 'b', en(1))).toBe(true)
  })

  it('limpiarFallos borra los del origen y deja los demás', async () => {
    for (let i = 0; i < 5; i++) await anotarFallo(db, 'a', en(0))
    await anotarFallo(db, 'b', en(0))
    await limpiarFallos(db, 'a')
    expect(await puedeIntentar(db, 'a', en(1))).toBe(true)
    expect(await db.select().from(ingresosFallidos)).toHaveLength(1)
  })

  it('anotar un fallo borra los de más de 24 horas, de cualquier origen', async () => {
    await anotarFallo(db, 'viejo', en(-25 * 60))
    await anotarFallo(db, 'reciente', en(-23 * 60))
    await anotarFallo(db, 'a', en(0))
    const origenes = (await db.select().from(ingresosFallidos)).map((f) => f.origen).sort()
    expect(origenes).toEqual(['a', 'reciente'])
  })
})

describe('origenDeIngreso', () => {
  usarEntornoDeSesion()
  const con = (cabeceras: Record<string, string>) => origenDeIngreso(new Headers(cabeceras))

  it('toma la IP de x-vercel-forwarded-for, luego x-real-ip, luego el primer x-forwarded-for', () => {
    const vercel = con({
      'x-vercel-forwarded-for': '1.1.1.1',
      'x-real-ip': '2.2.2.2',
      'x-forwarded-for': '3.3.3.3, 4.4.4.4',
    })
    const real = con({ 'x-real-ip': '2.2.2.2', 'x-forwarded-for': '3.3.3.3, 4.4.4.4' })
    const reenviado = con({ 'x-forwarded-for': '3.3.3.3, 4.4.4.4' })
    expect(new Set([vercel, real, reenviado]).size).toBe(3)
    expect(con({ 'x-vercel-forwarded-for': '1.1.1.1' })).toBe(vercel)
    expect(con({ 'x-real-ip': '2.2.2.2' })).toBe(real)
    expect(con({ 'x-forwarded-for': ' 3.3.3.3 ,9.9.9.9' })).toBe(reenviado)
  })

  it('sin cabeceras usa la constante "local"', () => {
    expect(con({})).toBe(con({ 'x-forwarded-for': '' }))
    expect(con({})).not.toBe(con({ 'x-real-ip': '2.2.2.2' }))
  })

  it('es un HMAC: no contiene la IP y cambia con SECRETO_SESION', () => {
    const origen = con({ 'x-real-ip': '2.2.2.2' })
    expect(origen).toMatch(/^[0-9a-f]{64}$/)
    process.env.SECRETO_SESION = 'b'.repeat(40)
    expect(con({ 'x-real-ip': '2.2.2.2' })).not.toBe(origen)
  })

  it('sin SECRETO_SESION lanza un error que lo nombra', () => {
    delete process.env.SECRETO_SESION
    expect(() => con({})).toThrow(/SECRETO_SESION/)
  })
})
