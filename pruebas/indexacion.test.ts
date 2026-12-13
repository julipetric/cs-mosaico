import { describe, expect, it } from 'vitest'
import {
  encabezadosRobots,
  indexando,
  metaRobots,
  reglasRobots,
} from '@/indexacion'

describe('indexando', () => {
  it('sólo con INDEXAR igual a "si"', () => {
    expect(indexando({ INDEXAR: 'si' })).toBe(true)
  })

  it('cualquier otro valor deja el sitio fuera de los buscadores', () => {
    expect(indexando({})).toBe(false)
    expect(indexando({ INDEXAR: '' })).toBe(false)
    expect(indexando({ INDEXAR: 'Si' })).toBe(false)
    expect(indexando({ INDEXAR: 'sí' })).toBe(false)
    expect(indexando({ INDEXAR: 'true' })).toBe(false)
    expect(indexando({ INDEXAR: ' si ' })).toBe(false)
  })
})

describe('metaRobots', () => {
  it('pide noindex y nofollow cuando no se indexa', () => {
    expect(metaRobots({})).toEqual({ index: false, follow: false })
  })

  it('no agrega nada cuando se indexa', () => {
    expect(metaRobots({ INDEXAR: 'si' })).toBeUndefined()
  })
})

describe('encabezadosRobots', () => {
  it('sin indexar, marca todo el sitio con una sola regla', () => {
    const reglas = encabezadosRobots({})
    expect(reglas).toEqual([
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ])
  })

  it('indexando, marca sólo el panel', () => {
    const reglas = encabezadosRobots({ INDEXAR: 'si' })
    expect(reglas).toEqual([
      {
        source: '/panel/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ])
  })
})

describe('reglasRobots', () => {
  it('sin indexar permite rastrear para que los buscadores vean el noindex', () => {
    const r = reglasRobots({}, 'https://csmosaico.vercel.app')
    expect(r.rules).toEqual({ userAgent: '*', allow: '/' })
    expect(r.sitemap).toBeUndefined()
  })

  it('indexando excluye el panel y publica el mapa del sitio', () => {
    const r = reglasRobots({ INDEXAR: 'si' }, 'https://csmosaico.vercel.app')
    expect(r.rules).toEqual({ userAgent: '*', allow: '/', disallow: '/panel' })
    expect(r.sitemap).toBe('https://csmosaico.vercel.app/sitemap.xml')
  })
})
