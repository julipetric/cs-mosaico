/*
 * Reglas de indexación del sitio. Sin dependencias de framework para poder usarse desde
 * `next.config.ts`, `robots.ts` y los metadatos de las páginas.
 */

type Entorno = Record<string, string | undefined>

interface ReglaEncabezado {
  source: string
  headers: { key: string; value: string }[]
}

const NO_INDEXAR = 'noindex, nofollow'

/** Los buscadores sólo indexan con `INDEXAR` exactamente igual a `si`. */
export function indexando(entorno: Entorno = process.env): boolean {
  return entorno.INDEXAR === 'si'
}

/** Etiqueta `robots` de las páginas: sólo se agrega cuando el sitio no se indexa. */
export function metaRobots(entorno: Entorno = process.env): { index: false; follow: false } | undefined {
  return indexando(entorno) ? undefined : { index: false, follow: false }
}

/**
 * `X-Robots-Tag` para la configuración de Next. Sin indexar cubre todo el sitio; indexando,
 * el panel sigue excluido. Es una sola regla en cada caso para que el encabezado no se repita.
 */
export function encabezadosRobots(entorno: Entorno = process.env): ReglaEncabezado[] {
  const headers = [{ key: 'X-Robots-Tag', value: NO_INDEXAR }]
  return [{ source: indexando(entorno) ? '/panel/:path*' : '/:path*', headers }]
}

/**
 * Contenido de `robots.txt`. Sin indexar se permite rastrear: el rastreador tiene que poder
 * leer el `noindex` de cada página. Indexando se excluye el panel y se publica el mapa del sitio.
 */
export function reglasRobots(
  entorno: Entorno,
  base: string,
): {
  rules: { userAgent: string; allow: string; disallow?: string }
  sitemap?: string
} {
  if (!indexando(entorno)) return { rules: { userAgent: '*', allow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/panel' },
    sitemap: `${base}/sitemap.xml`,
  }
}
