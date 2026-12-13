import { describe, expect, it } from 'vitest'
import { crearSlug, esSlugValido } from '@/dominio/slug'

describe('crearSlug', () => {
  it('quita tildes, signos y espacios repetidos', () => {
    expect(crearSlug('Ángel Guardián  N° 2')).toBe('angel-guardian-n-2')
  })

  it('no deja guiones al principio ni al final', () => {
    expect(crearSlug('  ¡Hola!  ')).toBe('hola')
  })
})

describe('esSlugValido', () => {
  it('acepta minúsculas, números y guiones', () => {
    expect(esSlugValido('dos-fanales-2')).toBe(true)
  })

  it('rechaza lo que crearSlug nunca produce', () => {
    for (const valor of ['', '\u0000', 'A', 'con espacio', 'ñu', 'a/b', '../x', 'a\u0000b']) {
      expect(esSlugValido(valor)).toBe(false)
    }
  })
})
