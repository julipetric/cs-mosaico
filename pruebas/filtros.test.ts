import { describe, expect, it } from 'vitest'
import { leerAmbiente, rutaDeObras } from '@/app/(sitio)/obras/filtros'

describe('leerAmbiente', () => {
  it('acepta exterior e interior', () => {
    expect(leerAmbiente('exterior')).toBe('exterior')
    expect(leerAmbiente('interior')).toBe('interior')
  })

  it('ignora cualquier otro valor', () => {
    for (const valor of ['ambos', 'x', '', undefined, [], ['x', 'interior']]) {
      expect(leerAmbiente(valor)).toBeUndefined()
    }
  })

  it('con el parámetro repetido vale el primero', () => {
    expect(leerAmbiente(['interior', 'exterior'])).toBe('interior')
  })
})

describe('rutaDeObras', () => {
  it('sin filtros es la dirección del catálogo', () => {
    expect(rutaDeObras()).toBe('/obras')
  })

  it('lleva cada filtro, solo o combinado', () => {
    expect(rutaDeObras('lajas')).toBe('/obras?categoria=lajas')
    expect(rutaDeObras(undefined, 'interior')).toBe('/obras?ambiente=interior')
    expect(rutaDeObras('lajas', 'exterior')).toBe('/obras?categoria=lajas&ambiente=exterior')
  })

  it('codifica la categoría pedida', () => {
    expect(rutaDeObras('a&ambiente=x')).toBe('/obras?categoria=a%26ambiente%3Dx')
  })
})
