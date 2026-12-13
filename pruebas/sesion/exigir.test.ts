import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NOMBRE_COOKIE, firmarSesion } from '@/sesion/cookie'
import { usarEntornoDeSesion } from './ayuda'

// Almacén de cookies en memoria con la parte de `next/headers` que usa la guardia.
const almacen = new Map<string, string>()
const opcionesPuestas: Record<string, unknown>[] = []
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nombre: string) => (almacen.has(nombre) ? { name: nombre, value: almacen.get(nombre) } : undefined),
    set: (nombre: string, valor: string, opciones: Record<string, unknown>) => {
      almacen.set(nombre, valor)
      opcionesPuestas.push(opciones)
    },
    delete: (nombre: string) => void almacen.delete(nombre),
  }),
}))

const { SesionVencida, abrirSesion, cerrarSesion, exigirSesion, haySesion } = await import(
  '@/sesion/exigir'
)

describe('guardia de sesión', () => {
  usarEntornoDeSesion()
  beforeEach(() => {
    almacen.clear()
    opcionesPuestas.length = 0
  })

  it('sin cookie no hay sesión y exigirSesion lanza SesionVencida', async () => {
    expect(await haySesion()).toBe(false)
    await expect(exigirSesion()).rejects.toBeInstanceOf(SesionVencida)
  })

  it('abrirSesion deja una cookie httpOnly, lax, de ruta "/" y de 60 días', async () => {
    await abrirSesion()
    expect(await haySesion()).toBe(true)
    await expect(exigirSesion()).resolves.toBeUndefined()
    expect(opcionesPuestas[0]).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 24 * 60 * 60,
      secure: false,
    })
  })

  it('cerrarSesion borra la cookie', async () => {
    await abrirSesion()
    await cerrarSesion()
    expect(almacen.has(NOMBRE_COOKIE)).toBe(false)
    expect(await haySesion()).toBe(false)
  })

  it('un token inválido en la cookie no es sesión', async () => {
    almacen.set(NOMBRE_COOKIE, 'basura')
    expect(await haySesion()).toBe(false)
    almacen.set(NOMBRE_COOKIE, await firmarSesion())
    process.env.CLAVE_HASH = 'cambiada'
    await expect(exigirSesion()).rejects.toBeInstanceOf(SesionVencida)
  })

  it('la cookie es secure en producción', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    await abrirSesion()
    vi.unstubAllEnvs()
    expect(opcionesPuestas[0]).toMatchObject({ secure: true })
  })
})
