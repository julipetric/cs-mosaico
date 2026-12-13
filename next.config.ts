import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Habilita `'use cache'` y `cacheTag`: las páginas públicas se cachean con la etiqueta
  // `obras` y el panel las invalida al guardar.
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite carga su binario WASM desde node_modules; no puede empaquetarse.
  serverExternalPackages: ['@electric-sql/pglite'],
}

export default nextConfig
