import { describe, expect, it } from 'vitest'
import { numeroWhatsapp, urlSitio } from '@/sitio'

describe('urlSitio', () => {
  it('usa URL_SITIO sin la barra final', () => {
    expect(urlSitio({ URL_SITIO: 'https://csmosaico.vercel.app/' })).toBe(
      'https://csmosaico.vercel.app',
    )
    expect(urlSitio({ URL_SITIO: 'https://ceci.example///' })).toBe('https://ceci.example')
    expect(urlSitio({ URL_SITIO: 'https://ceci.example' })).toBe('https://ceci.example')
  })

  it('prefiere URL_SITIO al dominio de producción de Vercel', () => {
    expect(
      urlSitio({
        URL_SITIO: 'https://ceci.example',
        VERCEL_PROJECT_PRODUCTION_URL: 'csmosaico.vercel.app',
      }),
    ).toBe('https://ceci.example')
  })

  it('con el dominio de producción de Vercel antepone https', () => {
    expect(urlSitio({ VERCEL_PROJECT_PRODUCTION_URL: 'csmosaico.vercel.app' })).toBe(
      'https://csmosaico.vercel.app',
    )
  })

  it('sin variables, o con ellas vacías, apunta al servidor local', () => {
    expect(urlSitio({})).toBe('http://localhost:3000')
    expect(urlSitio({ URL_SITIO: '', VERCEL_PROJECT_PRODUCTION_URL: '' })).toBe(
      'http://localhost:3000',
    )
    expect(urlSitio({ URL_SITIO: '  /  ' })).toBe('http://localhost:3000')
  })
})

describe('numeroWhatsapp', () => {
  it('devuelve el número configurado y undefined si está vacío o ausente', () => {
    expect(numeroWhatsapp({ WHATSAPP_NUMERO: '5493430000000' })).toBe('5493430000000')
    expect(numeroWhatsapp({ WHATSAPP_NUMERO: '  ' })).toBeUndefined()
    expect(numeroWhatsapp({})).toBeUndefined()
  })
})
