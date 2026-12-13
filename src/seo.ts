import { createHash } from 'node:crypto'
import type { Metadata } from 'next'
import { altDeFoto, etiquetaEstado, type Foto, type Obra } from '@/dominio/obra'

const ANCHO_COMPARTIR = 960
const LARGO_DESCRIPCION = 160

/** Direcciones locales (`/_local/...`) se completan con el sitio; las de Blob ya son absolutas. */
export function urlAbsoluta(url: string, base: string): string {
  return /^https?:\/\//.test(url) ? url : `${base}${url}`
}

/** Medidas de la versión de 960 px: se achica al ancho de 960 y nunca se agranda. */
export function medidasDeFoto960(foto: Pick<Foto, 'ancho' | 'alto'>): { ancho: number; alto: number } {
  if (foto.ancho <= ANCHO_COMPARTIR) return { ancho: foto.ancho, alto: foto.alto }
  return { ancho: ANCHO_COMPARTIR, alto: Math.round((foto.alto * ANCHO_COMPARTIR) / foto.ancho) }
}

/** Huella corta de la foto: cambia cuando la obra pasa a otra foto principal. */
export function versionDeFoto(foto: Pick<Foto, 'url960'>): string {
  return createHash('sha1').update(foto.url960).digest('hex').slice(0, 8)
}

function descripcionDeObra(obra: Obra): string {
  const propia = obra.descripcion?.replace(/\s+/g, ' ').trim()
  if (!propia) {
    return `${obra.titulo}: mosaico hecho a mano por Ceci Schaller. ${obra.categoria.nombre}. ${etiquetaEstado(obra)}.`
  }
  if (propia.length <= LARGO_DESCRIPCION) return propia
  const corte = propia.slice(0, LARGO_DESCRIPCION - 1)
  return `${corte.slice(0, corte.lastIndexOf(' '))}…`
}

/**
 * Metadatos de la ficha. La imagen para compartir es el JPEG de la foto principal
 * (`compartir.jpg`), que los servicios de mensajería muestran de forma confiable; el parámetro
 * `v` cambia con la foto para que quien la tenga guardada vuelva a pedirla.
 */
export function metadataObra(obra: Obra): Metadata {
  const ruta = `/obras/${obra.slug}`
  const principal = obra.fotos[0]
  const descripcion = descripcionDeObra(obra)
  const medidas = principal && medidasDeFoto960(principal)
  const imagen = principal &&
    medidas && {
      url: `${ruta}/compartir.jpg?v=${versionDeFoto(principal)}`,
      width: medidas.ancho,
      height: medidas.alto,
      alt: altDeFoto(principal, obra),
      type: 'image/jpeg',
    }
  return {
    title: obra.titulo,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      type: 'website',
      title: obra.titulo,
      description: descripcion,
      url: ruta,
      ...(imagen && { images: [imagen] }),
    },
    twitter: {
      card: imagen ? 'summary_large_image' : 'summary',
      title: obra.titulo,
      description: descripcion,
      ...(imagen && { images: [imagen.url] }),
    },
  }
}

export interface EntradaMapa {
  url: string
  images?: string[]
}

/** El mapa del sitio sólo existe cuando se indexa: inicio, catálogo y cada obra con su foto principal. */
export function entradasMapa(obras: Obra[], base: string, indexar: boolean): EntradaMapa[] {
  if (!indexar) return []
  return [
    { url: `${base}/` },
    { url: `${base}/obras` },
    ...obras.map((obra) => {
      const principal = obra.fotos[0]
      return {
        url: `${base}/obras/${obra.slug}`,
        ...(principal && { images: [urlAbsoluta(principal.url960, base)] }),
      }
    }),
  ]
}
