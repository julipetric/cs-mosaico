/** Perfil público de Ceci; el mensaje directo vive en `dominio/contacto`. */
export const URL_INSTAGRAM = 'https://www.instagram.com/cecischaller.mosaico/'
export const USUARIO_INSTAGRAM = '@cecischaller.mosaico'

type Entorno = Record<string, string | undefined>

/**
 * Dirección pública del sitio, sin barra final: `URL_SITIO` si está definida; si no, el dominio
 * de producción que Vercel informa; si no, el servidor local. Con ella se arman los enlaces
 * absolutos que viajan fuera del sitio, como los de los mensajes de consulta.
 */
export function urlSitio(entorno: Entorno = process.env): string {
  const propia = entorno.URL_SITIO?.trim().replace(/\/+$/, '')
  if (propia) return propia
  const vercel = entorno.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

/** Número de WhatsApp configurado, o `undefined`. Sólo se lee en el servidor. */
export function numeroWhatsapp(entorno: Entorno = process.env): string | undefined {
  const numero = entorno.WHATSAPP_NUMERO?.trim()
  return numero ? numero : undefined
}
