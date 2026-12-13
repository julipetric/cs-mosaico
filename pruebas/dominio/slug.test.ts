import { describe, expect, it } from 'vitest'
import { crearSlug } from '@/dominio/slug'

describe('crearSlug', () => {
  it('quita tildes, signos y espacios repetidos', () => {
    expect(crearSlug('Ángel Guardián  N° 2')).toBe('angel-guardian-n-2')
  })

  it('no deja guiones al principio ni al final', () => {
    expect(crearSlug('  ¡Hola!  ')).toBe('hola')
  })
})
