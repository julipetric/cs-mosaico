import { describe, expect, it } from 'vitest'
import type { Foto, Obra } from '@/dominio/obra'
import {
  medidasDeFoto960,
  entradasMapa,
  metadataObra,
  urlAbsoluta,
  versionDeFoto,
} from '@/seo'

const BASE = 'https://csmosaico.vercel.app'

function foto(sobre: Partial<Foto> = {}): Foto {
  return {
    id: 'f1',
    orden: 0,
    ancho: 3000,
    alto: 4000,
    url480: '/_local/o/a-480.webp',
    url960: '/_local/o/a-960.webp',
    url1800: '/_local/o/a-1800.webp',
    alt: null,
    ...sobre,
  }
}

function obra(sobre: Partial<Obra> = {}): Obra {
  return {
    id: 'o1',
    slug: 'sakura',
    titulo: 'Sakura',
    categoria: {
      id: 'c1',
      nombre: 'Cuadros',
      slug: 'cuadros',
      descripcion: null,
      medidas: null,
      tiempoEncargo: null,
    },
    descripcion: 'Ramas de cerezo en flor.',
    medidas: '40 x 60 cm',
    tiempoEncargo: null,
    ambiente: null,
    precio: 45000,
    estado: 'disponible',
    stock: 1,
    destacada: false,
    visible: true,
    creadaEn: new Date('2026-01-01T00:00:00Z'),
    fotos: [foto()],
    ...sobre,
  }
}

describe('urlAbsoluta', () => {
  it('antepone el sitio a las rutas locales', () => {
    expect(urlAbsoluta('/_local/o/a.webp', BASE)).toBe(`${BASE}/_local/o/a.webp`)
  })

  it('deja intactas las direcciones que ya son absolutas', () => {
    const blob = 'https://abc.public.blob.vercel-storage.com/o/a.webp'
    expect(urlAbsoluta(blob, BASE)).toBe(blob)
  })
})

describe('medidasDeFoto960', () => {
  it('escala al ancho de 960 conservando la proporción', () => {
    expect(medidasDeFoto960({ ancho: 3000, alto: 4000 })).toEqual({ ancho: 960, alto: 1280 })
  })

  it('no agranda las fotos más angostas que 960', () => {
    expect(medidasDeFoto960({ ancho: 800, alto: 600 })).toEqual({ ancho: 800, alto: 600 })
  })
})

describe('versionDeFoto', () => {
  it('cambia con la dirección de la foto y es estable para la misma', () => {
    const a = versionDeFoto(foto())
    expect(a).toBe(versionDeFoto(foto()))
    expect(a).not.toBe(versionDeFoto(foto({ url960: '/_local/o/b-960.webp' })))
    expect(a).toMatch(/^[0-9a-f]{8}$/)
  })
})

describe('metadataObra', () => {
  it('usa el título como título de página y de Open Graph', () => {
    const m = metadataObra(obra())
    expect(m.title).toBe('Sakura')
    expect(m.openGraph?.title).toBe('Sakura')
  })

  it('describe con el texto de la obra', () => {
    expect(metadataObra(obra()).description).toBe('Ramas de cerezo en flor.')
  })

  it('arma una descripción propia cuando la obra no tiene', () => {
    const m = metadataObra(obra({ descripcion: null }))
    expect(m.description).toBe('Sakura: mosaico hecho a mano por Ceci Schaller. Cuadros. Disponible.')
  })

  it('recorta las descripciones largas sin cortar palabras', () => {
    const larga = 'palabra '.repeat(60).trim()
    const d = String(metadataObra(obra({ descripcion: larga })).description)
    expect(d.length).toBeLessThanOrEqual(160)
    expect(d.endsWith('…')).toBe(true)
    expect(d).not.toMatch(/palabr…$/)
  })

  it('declara la foto principal como JPEG con medidas y texto alternativo', () => {
    const m = metadataObra(obra())
    const [imagen] = m.openGraph?.images as { url: string; width: number; height: number; alt: string; type: string }[]
    expect(imagen.url).toMatch(/^\/obras\/sakura\/compartir\.jpg\?v=[0-9a-f]{8}$/)
    expect(imagen.width).toBe(960)
    expect(imagen.height).toBe(1280)
    expect(imagen.alt).toBe('Sakura, Cuadros')
    expect(imagen.type).toBe('image/jpeg')
  })

  it('usa el texto alternativo propio de la foto', () => {
    const m = metadataObra(obra({ fotos: [foto({ alt: 'Cerezo rosado' })] }))
    const [imagen] = m.openGraph?.images as { alt: string }[]
    expect(imagen.alt).toBe('Cerezo rosado')
  })

  it('apunta la dirección canónica y la de Open Graph a la ficha', () => {
    const m = metadataObra(obra())
    expect(m.alternates?.canonical).toBe('/obras/sakura')
    expect(m.openGraph?.url).toBe('/obras/sakura')
  })

  it('sin fotos no declara imagen', () => {
    const m = metadataObra(obra({ fotos: [] }))
    expect(m.openGraph?.images).toBeUndefined()
  })
})

describe('entradasMapa', () => {
  const obras = [
    obra(),
    obra({ id: 'o2', slug: 'hogar', titulo: 'Hogar', fotos: [foto({ url960: `${BASE}/x.webp` })] }),
    obra({ id: 'o3', slug: 'sin-fotos', fotos: [] }),
  ]

  it('sin indexar queda vacío', () => {
    expect(entradasMapa(obras, BASE, false)).toEqual([])
  })

  it('lista el inicio, el catálogo y cada obra visible con su foto principal', () => {
    const e = entradasMapa(obras, BASE, true)
    expect(e.map((x) => x.url)).toEqual([
      `${BASE}/`,
      `${BASE}/obras`,
      `${BASE}/obras/sakura`,
      `${BASE}/obras/hogar`,
      `${BASE}/obras/sin-fotos`,
    ])
    expect(e[2].images).toEqual([`${BASE}/_local/o/a-960.webp`])
    expect(e[3].images).toEqual([`${BASE}/x.webp`])
    expect(e[4].images).toBeUndefined()
  })
})
