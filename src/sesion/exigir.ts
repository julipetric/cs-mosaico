import { cookies } from 'next/headers'
import { DURACION_SESION_SEGUNDOS, NOMBRE_COOKIE, firmarSesion, leerSesion } from './cookie'

/** El panel la captura para pedir el ingreso sin perder lo que la persona estaba escribiendo. */
export class SesionVencida extends Error {
  constructor() {
    super('La sesión venció o no existe')
    this.name = 'SesionVencida'
  }
}

/** Verdadero si la cookie de la petición trae una sesión vigente. */
export async function haySesion(): Promise<boolean> {
  const token = (await cookies()).get(NOMBRE_COOKIE)?.value
  return token ? leerSesion(token) : false
}

/** Verifica la sesión en el servidor; cada acción del panel y cada subida la llaman. */
export async function exigirSesion(): Promise<void> {
  if (!(await haySesion())) throw new SesionVencida()
}

/** Sólo en una acción de servidor o un route handler: es donde Next permite escribir cookies. */
export async function abrirSesion(): Promise<void> {
  const token = await firmarSesion()
  ;(await cookies()).set(NOMBRE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACION_SESION_SEGUNDOS,
  })
}

export async function cerrarSesion(): Promise<void> {
  ;(await cookies()).delete(NOMBRE_COOKIE)
}
