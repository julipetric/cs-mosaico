import { readFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { cacheLife, cacheTag } from 'next/cache'
import sharp from 'sharp'
import { ETIQUETA_OBRAS, obraPorSlug } from '@/db/publico'

const MAXIMO_BYTES = 300 * 1024
const CALIDADES = [82, 74, 66, 58, 50, 42]
const PREFIJO_LOCAL = '/_local/'
const RAIZ_LOCAL = join(process.cwd(), 'public', '_local')

/**
 * Bytes de la foto tal como está guardada: en disco para las locales, por red para las de Blob.
 * La dirección sale siempre de la base de datos; el pedido nunca aporta una.
 */
async function leerFoto(url: string): Promise<Buffer> {
  if (url.startsWith(PREFIJO_LOCAL)) {
    const ruta = resolve(RAIZ_LOCAL, url.slice(PREFIJO_LOCAL.length))
    if (!ruta.startsWith(RAIZ_LOCAL + sep)) throw new Error('Ruta de foto fuera de la carpeta local')
    return readFile(ruta)
  }
  const respuesta = await fetch(url)
  if (!respuesta.ok) throw new Error(`No se pudo leer la foto (${respuesta.status})`)
  return Buffer.from(await respuesta.arrayBuffer())
}

/**
 * JPEG de la foto principal de 960 px, en base64 para poder cachearlo. Pasa a menos calidad
 * hasta entrar en 300 KB. `null` si la obra no existe, está oculta o no tiene fotos.
 */
async function jpegDeObra(slug: string): Promise<string | null> {
  'use cache: remote'
  cacheTag(ETIQUETA_OBRAS)
  cacheLife({ stale: 300, revalidate: 3600, expire: 2592000 })
  const obra = await obraPorSlug(slug)
  const foto = obra?.fotos[0]
  if (!foto) return null
  const origen = await leerFoto(foto.url960)
  let salida = Buffer.alloc(0)
  for (const quality of CALIDADES) {
    salida = await sharp(origen, { failOn: 'error' })
      .rotate()
      .flatten({ background: '#2b3336' })
      .resize({ width: 960, withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer()
    if (salida.length <= MAXIMO_BYTES) break
  }
  return salida.toString('base64')
}

export async function GET(
  _pedido: Request,
  { params }: RouteContext<'/obras/[slug]/compartir.jpg'>,
) {
  const { slug } = await params
  const base64 = await jpegDeObra(slug)
  if (!base64) return new Response('No encontrada', { status: 404 })
  return new Response(Buffer.from(base64, 'base64'), {
    headers: {
      'Content-Type': 'image/jpeg',
      // Un día de caché más hasta siete de revalidación en segundo plano: una obra oculta
      // desaparece de las cachés compartidas en unos ocho días como máximo.
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  })
}
