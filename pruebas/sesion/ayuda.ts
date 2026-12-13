import { randomBytes } from 'node:crypto'
import { afterEach, beforeEach } from 'vitest'

const VARIABLES = ['CLAVE_HASH', 'SECRETO_SESION'] as const

/** Genera una clave de prueba distinta en cada llamada: ninguna credencial entra al repo. */
export function claveAleatoria(): string {
  return randomBytes(12).toString('base64url')
}

/**
 * Deja `CLAVE_HASH` y `SECRETO_SESION` con valores generados en cada prueba y los restituye
 * al terminar. Devuelve el acceso a los valores vigentes.
 */
export function usarEntornoDeSesion() {
  const originales: Record<string, string | undefined> = {}
  beforeEach(() => {
    for (const v of VARIABLES) originales[v] = process.env[v]
    process.env.CLAVE_HASH = `hash-de-prueba-${randomBytes(8).toString('hex')}`
    process.env.SECRETO_SESION = randomBytes(32).toString('hex')
  })
  afterEach(() => {
    for (const v of VARIABLES) {
      if (originales[v] === undefined) delete process.env[v]
      else process.env[v] = originales[v]
    }
  })
}
