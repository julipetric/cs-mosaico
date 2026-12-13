import type { NextConfig } from 'next'
import { encabezadosRobots } from './src/indexacion.ts'
import { encabezadosSeguridad } from './src/seguridad.ts'

const nextConfig: NextConfig = {
  // Habilita `'use cache'` y `cacheTag`: las páginas públicas se cachean con la etiqueta
  // `obras` y el panel las invalida al guardar.
  cacheComponents: true,
  // PGlite carga su binario WASM desde node_modules; no puede empaquetarse.
  serverExternalPackages: ['@electric-sql/pglite'],
  // Sin DATABASE_URL el build usa PGlite, que admite un solo proceso sobre `.datos-locales`:
  // el prerenderizado corre con un único trabajador.
  ...(!process.env.DATABASE_URL && {
    experimental: { cpus: 1, staticGenerationMaxConcurrency: 1 },
  }),
  // No anuncia el framework en cada respuesta.
  poweredByHeader: false,
  async headers() {
    return [...encabezadosSeguridad(), ...encabezadosRobots()]
  },
}

export default nextConfig
