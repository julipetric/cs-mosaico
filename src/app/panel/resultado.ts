/**
 * Respuesta de toda acción del panel. `sesion`: la sesión venció o no existe; `datos`: lo
 * enviado no es válido o la obra ya no existe; `error`: falla del sitio. El mensaje siempre
 * está listo para mostrarse tal cual y nunca trae detalles internos. `campos` indica, por
 * nombre de campo del formulario, qué está mal y cómo corregirlo; `id` es la obra guardada.
 */
export type Resultado =
  | { ok: true; mensaje?: string; id?: string }
  | {
      ok: false
      motivo: 'sesion' | 'datos' | 'error'
      mensaje: string
      campos?: Record<string, string>
    }

export const MENSAJE_SESION = 'Tu sesión venció. Entrá de nuevo.'
export const MENSAJE_ERROR = 'No se pudo guardar. Probá de nuevo en un rato.'
export const MENSAJE_OBRA_INEXISTENTE = 'Esa obra ya no está. Recargá la lista.'

export const fallo = (
  motivo: 'sesion' | 'datos' | 'error',
  mensaje: string,
  campos?: Record<string, string>,
): Resultado => (campos ? { ok: false, motivo, mensaje, campos } : { ok: false, motivo, mensaje })
