/*
 * Encabezados de seguridad de todas las rutas. Sin dependencias de framework para poder
 * usarse desde `next.config.ts`.
 */

interface ReglaEncabezado {
  source: string
  headers: { key: string; value: string }[]
}

/**
 * Evita que el navegador adivine tipos de contenido, recorta el referente que se envía a
 * otros sitios y prohíbe que otra página enmarque el sitio (`X-Frame-Options` para los
 * navegadores viejos, `frame-ancestors` para el resto).
 */
export function encabezadosSeguridad(): ReglaEncabezado[] {
  return [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      ],
    },
  ]
}
