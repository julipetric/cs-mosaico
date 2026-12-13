import { createHmac, hkdfSync } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'

export const NOMBRE_COOKIE = 'csmosaico_sesion'
export const DURACION_SESION_SEGUNDOS = 60 * 24 * 60 * 60

const LARGO_MINIMO_SECRETO = 32
const ALGORITMO = 'HS256'
const SUJETO = 'panel'

/**
 * Lee una variable obligatoria. Sin ella nadie ingresa y ningún token vale: el error nombra
 * la variable y nunca su valor.
 */
function variableObligatoria(nombre: string, largoMinimo = 1): string {
  const valor = process.env[nombre]
  if (!valor || valor.length < largoMinimo) {
    throw new Error(
      largoMinimo > 1
        ? `Falta la variable de entorno ${nombre} (al menos ${largoMinimo} caracteres)`
        : `Falta la variable de entorno ${nombre}`,
    )
  }
  return valor
}

/** Secreto de la sesión: de 32 caracteres o más. */
export function secretoSesion(): string {
  return variableObligatoria('SECRETO_SESION', LARGO_MINIMO_SECRETO)
}

/** HMAC-SHA256 en hexadecimal, con SECRETO_SESION como llave. */
export function hmacConSecreto(texto: string): string {
  return createHmac('sha256', secretoSesion()).update(texto).digest('hex')
}

/**
 * Llave de firma derivada de SECRETO_SESION y CLAVE_HASH: al cambiar cualquiera de las dos,
 * las sesiones abiertas dejan de valer.
 */
function llaveDeFirma(): Uint8Array {
  const secreto = secretoSesion()
  const hash = variableObligatoria('CLAVE_HASH')
  return new Uint8Array(hkdfSync('sha256', secreto, hash, 'csmosaico:sesion:v1', 32))
}

const segundos = (fecha: Date) => Math.floor(fecha.getTime() / 1000)

/** Token HS256 que vence a los 60 días de `ahora`. */
export async function firmarSesion(ahora: Date = new Date()): Promise<string> {
  const llave = llaveDeFirma()
  return new SignJWT({})
    .setProtectedHeader({ alg: ALGORITMO })
    .setSubject(SUJETO)
    .setIssuedAt(segundos(ahora))
    .setExpirationTime(segundos(ahora) + DURACION_SESION_SEGUNDOS)
    .sign(llave)
}

/** Verdadero si el token es nuestro, no está alterado y no venció a `ahora`. */
export async function leerSesion(token: string, ahora: Date = new Date()): Promise<boolean> {
  try {
    const llave = llaveDeFirma()
    await jwtVerify(token, llave, { algorithms: [ALGORITMO], subject: SUJETO, currentDate: ahora })
    return true
  } catch {
    return false
  }
}
