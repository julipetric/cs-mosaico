import { updateTag } from 'next/cache'
import { ZodError } from 'zod'
import { ETIQUETA_OBRAS } from '@/db/publico'
import { ObraInexistente } from '@/db/obras'
import { PrecioInvalido } from '@/dominio/precio'
import { SesionVencida, exigirSesion } from '@/sesion/exigir'
import {
  MENSAJE_ERROR,
  MENSAJE_OBRA_INEXISTENTE,
  MENSAJE_SESION,
  fallo,
  type Resultado,
} from './resultado'

/** Lo recibido no tiene la forma esperada: el mensaje es para mostrar a la persona. */
export class DatosInvalidos extends Error {
  constructor(
    mensaje: string,
    readonly campos?: Record<string, string>,
  ) {
    super(mensaje)
    this.name = 'DatosInvalidos'
  }
}

/**
 * Envoltura común de las acciones que cambian obras. Verifica la sesión antes de que el
 * trabajo lea ningún dato recibido; si el trabajo termina, invalida la caché del sitio
 * público para que el cambio se vea de inmediato. Todo error se traduce a un `Resultado`
 * sin detalles internos y se registra en el servidor.
 */
export async function protegida(
  trabajo: () => Promise<string | void | { mensaje?: string; id?: string }>,
): Promise<Resultado> {
  try {
    await exigirSesion()
  } catch (error) {
    if (error instanceof SesionVencida) return fallo('sesion', MENSAJE_SESION)
    console.error('[panel] No se pudo verificar la sesión', error)
    return fallo('error', MENSAJE_ERROR)
  }
  let salida: Awaited<ReturnType<typeof trabajo>>
  try {
    salida = await trabajo()
  } catch (error) {
    if (error instanceof DatosInvalidos) return fallo('datos', error.message, error.campos)
    if (error instanceof PrecioInvalido) {
      return fallo('datos', 'Escribí el precio en pesos, por ejemplo 45.000, o dejalo vacío.')
    }
    if (error instanceof ObraInexistente) return fallo('datos', MENSAJE_OBRA_INEXISTENTE)
    if (error instanceof ZodError) return fallo('datos', MENSAJE_OBRA_INEXISTENTE)
    console.error('[panel] Falló una acción', error)
    return fallo('error', MENSAJE_ERROR)
  }
  updateTag(ETIQUETA_OBRAS)
  if (!salida) return { ok: true }
  if (typeof salida === 'string') return { ok: true, mensaje: salida }
  return { ok: true, ...salida }
}
