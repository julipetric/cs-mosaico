import { describe, expect, it } from 'vitest'
import { renglonesDe } from '@/app/(sitio)/obras/[slug]/renglones'

describe('renglonesDe', () => {
  it('cuenta los renglones que ocupa el título sin cortar palabras', () => {
    expect(renglonesDe('Sakura')).toBe(1)
    expect(renglonesDe('Corazón lila y gris')).toBe(2)
    expect(renglonesDe('Corazón amarillo y naranja con margarita')).toBe(3)
  })

  it('una palabra más larga que el renglón ocupa uno solo', () => {
    expect(renglonesDe('Electroencefalografista')).toBe(1)
  })
})
