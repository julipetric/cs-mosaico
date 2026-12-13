import { beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '@/db/conexion'
import { ingresosFallidos } from '@/db/esquema'
import { limpiarFallos, origenDeIngreso, reservarIntento } from '@/sesion/limite'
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
  const reservar = (origen: string, minutos: number) => reservarIntento(db, origen, en(minutos))

  it('permite 5 reservas y rechaza la sexta', async () => {
    for (let i = 0; i < 5; i++) expect(await reservar('a', i)).toBe(true)
    expect(await reservar('a', 5)).toBe(false)
    expect(await reservar('a', 14)).toBe(false)
  })

  it('a los 16 minutos vuelve a permitir', async () => {
    for (let i = 0; i < 5; i++) await reservar('a', 0)
    expect(await reservar('a', 15)).toBe(false)
    expect(await reservar('a', 16)).toBe(true)
  })

  it('otro origen no se ve afectado', async () => {
    for (let i = 0; i < 5; i++) await reservar('a', 0)
    expect(await reservar('a', 1)).toBe(false)
    expect(await reservar('b', 1)).toBe(true)
  })

  it('un intento rechazado no extiende la pausa ni se registra', async () => {
    for (let i = 0; i < 5; i++) await reservar('a', 0)
    for (let m = 1; m <= 14; m++) expect(await reservar('a', m)).toBe(false)
    expect(await db.select().from(ingresosFallidos)).toHaveLength(5)
    expect(await reservar('a', 16)).toBe(true)
  })

  it('10 reservas en paralelo dejan exactamente 5 verdaderas', async () => {
    const resultados = await Promise.all(Array.from({ length: 10 }, () => reservar('a', 0)))
    expect(resultados.filter(Boolean)).toHaveLength(5)
    expect(await db.select().from(ingresosFallidos)).toHaveLength(5)
  })

  it('limpiarFallos libera el origen y deja los demás', async () => {
    for (let i = 0; i < 5; i++) await reservar('a', 0)
    await reservar('b', 0)
    await limpiarFallos(db, 'a')
    expect(await reservar('a', 1)).toBe(true)
    expect(await db.select().from(ingresosFallidos)).toHaveLength(2)
  })

  it('reservar borra los registros de más de 24 horas, de cualquier origen', async () => {
    await reservar('viejo', -25 * 60)
    await reservar('reciente', -23 * 60)
    await reservar('a', 0)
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
