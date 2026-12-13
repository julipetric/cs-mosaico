import { describe, expect, it } from 'vitest'
import { enlaceConsulta } from '@/dominio/contacto'

const obra = { titulo: 'Hogar', estado: 'disponible' as const, url: 'https://x.test/obras/hogar' }

describe('enlaceConsulta', () => {
  it('abre WhatsApp con el número en dígitos y un mensaje que nombra la obra', () => {
    const url = new URL(enlaceConsulta({ numero: '+54 9 343 000-0000', obra }))
    expect(url.origin + url.pathname).toBe('https://wa.me/5493430000000')
    expect(url.searchParams.get('text')).toBe(
      'Hola Ceci, quería consultarte por «Hogar»: https://x.test/obras/hogar',
    )
  })

  it('adapta el mensaje al estado de la obra', () => {
    const texto = (estado: 'por_encargo' | 'vendida') =>
      new URL(enlaceConsulta({ numero: '5493430000000', obra: { ...obra, estado } })).searchParams.get('text')
    expect(texto('por_encargo')).toBe(
      'Hola Ceci, me gustaría encargarte una obra como «Hogar»: https://x.test/obras/hogar',
    )
    expect(texto('vendida')).toBe(
      'Hola Ceci, me gustó «Hogar» y quería algo parecido: https://x.test/obras/hogar',
    )
  })

  it('usa el mensaje de encargo y el de contacto general cuando no hay obra', () => {
    const encargo = new URL(enlaceConsulta({ numero: '5493430000000', encargo: true }))
    expect(encargo.searchParams.get('text')).toBe(
      'Hola Ceci, tengo una idea para un mosaico y quería contártela.',
    )
    const general = new URL(enlaceConsulta({ numero: '5493430000000' }))
    expect(general.searchParams.get('text')).toBe('Hola Ceci, vi tu página y quería consultarte.')
  })

  it('lleva al mensaje directo de Instagram mientras no hay número configurado', () => {
    expect(enlaceConsulta({ obra: undefined })).toBe('https://ig.me/m/cecischaller.mosaico')
    expect(enlaceConsulta({ numero: '', obra })).toBe('https://ig.me/m/cecischaller.mosaico')
  })
})
