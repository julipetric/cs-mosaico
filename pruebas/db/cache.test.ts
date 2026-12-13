import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Las funciones cacheadas se leen al pedir la página, en instancias distintas: la caché tiene
 * que ser compartida y tener vencimiento propio. No hay forma de ejecutar la directiva fuera
 * de Next, así que se verifica el texto de cada archivo que la usa.
 */
const ARCHIVOS = ['src/db/publico.ts', 'src/app/(sitio)/obras/[slug]/compartir.jpg/route.ts']

describe('funciones cacheadas', () => {
  for (const archivo of ARCHIVOS) {
    const fuente = readFileSync(archivo, 'utf8')
    it(`${archivo}: caché compartida con vida acotada`, () => {
      expect(fuente).not.toMatch(/['"]use cache['"]/)
      expect(fuente).not.toMatch(/cacheLife\(\s*['"]max['"]/)
      const directivas = fuente.match(/^\s*'use cache: remote'$/gm) ?? []
      const vidas = fuente.match(/cacheLife\(\{[^}]*revalidate:\s*3600[^}]*\}\)/g) ?? []
      expect(directivas.length).toBeGreaterThan(0)
      expect(vidas).toHaveLength(directivas.length)
    })
  }
})
