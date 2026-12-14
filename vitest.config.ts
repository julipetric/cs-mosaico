import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['pruebas/**/*.test.ts'],
    // Las pruebas de base levantan un PGlite en memoria y le aplican todas las migraciones; con
    // los archivos corriendo en paralelo eso supera el límite de 5 segundos que trae Vitest.
    testTimeout: 20_000,
  },
})
