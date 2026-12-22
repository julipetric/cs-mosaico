import { describe, expect, it } from 'vitest'
import { canalConsulta, enlaceConsulta, notaConsulta, textoConsultaGeneral } from '@/dominio/contacto'

const obra = {
  titulo: 'Hogar',
  estado: 'disponible' as const,
  precio: 45000,
  url: 'https://x.test/obras/hogar',
}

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
      new URL(
        enlaceConsulta({ numero: '5493430000000', obra: { ...obra, estado } }),
      ).searchParams.get('text')
    expect(texto('por_encargo')).toBe(
      'Hola Ceci, me gustaría encargarte una obra como «Hogar»: https://x.test/obras/hogar',
    )
    expect(texto('vendida')).toBe(
      'Hola Ceci, me gustó «Hogar» y quería algo parecido: https://x.test/obras/hogar',
    )
  })

  it('sin precio cargado, lo pregunta', () => {
    const texto = (estado: 'disponible' | 'por_encargo') =>
      new URL(
        enlaceConsulta({ numero: '5493430000000', obra: { ...obra, estado, precio: null } }),
      ).searchParams.get('text')
    expect(texto('disponible')).toBe(
      'Hola Ceci, me gustó «Hogar». ¿Qué precio tiene? https://x.test/obras/hogar',
    )
    expect(texto('por_encargo')).toBe(
      'Hola Ceci, me gustó «Hogar». ¿Qué precio tendría una así? https://x.test/obras/hogar',
    )
  })

  it('pregunta también las medidas y el tiempo que la ficha no muestra', () => {
    const texto = (o: Partial<Parameters<typeof enlaceConsulta>[0]['obra']>) =>
      new URL(
        enlaceConsulta({ numero: '5493430000000', obra: { ...obra, estado: 'por_encargo', ...o } }),
      ).searchParams.get('text')
    expect(texto({ precio: null, pendientes: { medidas: true, tiempo: true } })).toBe(
      'Hola Ceci, me gustó «Hogar». ¿Qué precio y qué medidas tendría una así y cuánto tarda? https://x.test/obras/hogar',
    )
    expect(texto({ precio: null, pendientes: { medidas: false, tiempo: true } })).toBe(
      'Hola Ceci, me gustó «Hogar». ¿Qué precio tendría una así y cuánto tarda? https://x.test/obras/hogar',
    )
    expect(texto({ pendientes: { medidas: true, tiempo: false } })).toBe(
      'Hola Ceci, me gustaría encargarte una obra como «Hogar». ¿Qué medidas tendría una así? https://x.test/obras/hogar',
    )
    expect(
      texto({ estado: 'disponible', precio: null, pendientes: { medidas: true, tiempo: false } }),
    ).toBe(
      'Hola Ceci, me gustó «Hogar». ¿Qué precio y qué medidas tiene? https://x.test/obras/hogar',
    )
  })

  it('desde una categoría cuenta qué se estaba mirando y qué se busca', () => {
    const url = new URL(
      enlaceConsulta({
        numero: '5493430000000',
        interes: { categoria: 'Guardianes', pedido: 'quería algo en otro tamaño' },
      }),
    )
    expect(url.searchParams.get('text')).toBe(
      'Hola Ceci, vi «Guardianes» en tu página y quería algo en otro tamaño.',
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

describe('canal y texto de la consulta', () => {
  it('nombra WhatsApp cuando hay número configurado', () => {
    expect(canalConsulta('+54 9 343 000-0000')).toBe('WhatsApp')
    expect(textoConsultaGeneral('5493430000000')).toBe('Escribime por WhatsApp')
    expect(textoConsultaGeneral('5493430000000', true)).toBe('Contame tu idea por WhatsApp')
  })

  it('nombra Instagram, y no WhatsApp, cuando falta el número', () => {
    for (const numero of [undefined, '', '   ', 'sin número']) {
      expect(canalConsulta(numero)).toBe('Instagram')
      expect(textoConsultaGeneral(numero)).toBe('Escribime por Instagram')
      expect(textoConsultaGeneral(numero, true)).toBe('Contame tu idea por Instagram')
    }
  })

  it('el texto es coherente con el enlace que se arma', () => {
    const numero = undefined
    expect(enlaceConsulta({ numero })).toContain('ig.me/m/cecischaller.mosaico')
    expect(textoConsultaGeneral(numero)).not.toContain('WhatsApp')
  })
})

describe('notaConsulta', () => {
  it('sólo promete el mensaje escrito cuando abre WhatsApp', () => {
    expect(notaConsulta('+54 9 343 000-0000')).toBe('Se abre WhatsApp con el mensaje ya escrito.')
    expect(notaConsulta(undefined)).toBe('Se abre un mensaje directo en Instagram.')
  })
})
