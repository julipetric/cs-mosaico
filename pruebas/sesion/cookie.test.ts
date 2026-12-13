import { SignJWT } from 'jose'
import { describe, expect, it } from 'vitest'
import { DURACION_SESION_SEGUNDOS, firmarSesion, leerSesion } from '@/sesion/cookie'
import { usarEntornoDeSesion } from './ayuda'

const DIA = 24 * 60 * 60 * 1000
const AHORA = new Date('2026-12-13T12:00:00Z')

describe('cookie de sesión', () => {
  usarEntornoDeSesion()

  it('dura 60 días', () => {
    expect(DURACION_SESION_SEGUNDOS).toBe(60 * 24 * 60 * 60)
  })

  it('una sesión vale a los 59 días y no a los 61', async () => {
    const token = await firmarSesion(AHORA)
    expect(await leerSesion(token, AHORA)).toBe(true)
    expect(await leerSesion(token, new Date(AHORA.getTime() + 59 * DIA))).toBe(true)
    expect(await leerSesion(token, new Date(AHORA.getTime() + 61 * DIA))).toBe(false)
  })

  it('un token alterado no vale', async () => {
    const token = await firmarSesion(AHORA)
    const [cabecera, carga, firma] = token.split('.')
    const otraFirma = `${firma.slice(0, -2)}${firma.endsWith('AA') ? 'BB' : 'AA'}`
    expect(await leerSesion(`${cabecera}.${carga}.${otraFirma}`, AHORA)).toBe(false)
    const cargaAjena = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(carga, 'base64url').toString()), exp: 9e9 }),
    ).toString('base64url')
    expect(await leerSesion(`${cabecera}.${cargaAjena}.${firma}`, AHORA)).toBe(false)
    expect(await leerSesion('basura', AHORA)).toBe(false)
    expect(await leerSesion('', AHORA)).toBe(false)
  })

  it('una sesión deja de valer al cambiar CLAVE_HASH o SECRETO_SESION', async () => {
    const token = await firmarSesion(AHORA)
    const hash = process.env.CLAVE_HASH
    process.env.CLAVE_HASH = `${hash}-nuevo`
    expect(await leerSesion(token, AHORA)).toBe(false)
    process.env.CLAVE_HASH = hash
    expect(await leerSesion(token, AHORA)).toBe(true)
    process.env.SECRETO_SESION = `${process.env.SECRETO_SESION}0`
    expect(await leerSesion(token, AHORA)).toBe(false)
  })

  it('sólo acepta HS256', async () => {
    const llave = new TextEncoder().encode(process.env.SECRETO_SESION)
    const hs512 = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS512' })
      .setExpirationTime(Math.floor(AHORA.getTime() / 1000) + 3600)
      .sign(llave)
    expect(await leerSesion(hs512, AHORA)).toBe(false)
    const sinFirma = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(
      JSON.stringify({ exp: 9e9 }),
    ).toString('base64url')}.`
    expect(await leerSesion(sinFirma, AHORA)).toBe(false)
  })

  describe('sin configuración', () => {
    for (const variable of ['CLAVE_HASH', 'SECRETO_SESION']) {
      it(`firmar lanza un error que nombra ${variable} y no su valor`, async () => {
        const valor = process.env[variable]!
        process.env[variable] = ''
        const error = await firmarSesion(AHORA).catch((e: Error) => e)
        expect(error).toBeInstanceOf(Error)
        expect((error as Error).message).toContain(variable)
        expect((error as Error).message).not.toContain(valor)
      })

      it(`ningún token vale si falta ${variable}`, async () => {
        const token = await firmarSesion(AHORA)
        delete process.env[variable]
        expect(await leerSesion(token, AHORA)).toBe(false)
      })
    }

    it('un SECRETO_SESION de menos de 32 caracteres cuenta como faltante', async () => {
      process.env.SECRETO_SESION = 'a'.repeat(31)
      await expect(firmarSesion(AHORA)).rejects.toThrow(/SECRETO_SESION/)
      process.env.SECRETO_SESION = 'a'.repeat(32)
      expect(await leerSesion(await firmarSesion(AHORA), AHORA)).toBe(true)
    })
  })
})
