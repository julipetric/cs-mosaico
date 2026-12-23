/**
 * Letras del título que entran por renglón en un celular, contadas para el lado seguro. En uno
 * bajo la letra es más chica y entran más.
 */
export const LETRAS_POR_RENGLON = { normal: 16, bajo: 19 }

/** Cuántos renglones ocupa un título en el celular: la foto deja libre el alto que necesitan. */
export function renglonesDe(titulo: string, letras: number): number {
  let renglones = 1
  let ocupado = 0
  for (const palabra of titulo.trim().split(/\s+/)) {
    const largo = ocupado === 0 ? palabra.length : ocupado + 1 + palabra.length
    if (ocupado > 0 && largo > letras) {
      renglones += 1
      ocupado = palabra.length
    } else {
      ocupado = largo
    }
  }
  return renglones
}
