import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import type { Foto } from '@/dominio/obra'
import { type Almacen, obtenerAlmacen } from './almacen'

/** La foto no pasa las reglas de carga: no es imagen, está dañada o pesa demasiado. */
export class FotoInvalida extends Error {}

const TAMANOS = [480, 960, 1800] as const
type Tamano = (typeof TAMANOS)[number]

/** Límite sobre el archivo tal como llega, antes de decodificarlo. */
const MAX_BYTES = 4 * 1024 * 1024
const CALIDAD_WEBP = 80

export interface FotoProcesada {
  /** Dimensiones de la imagen ya enderezada, tal como se ve tras aplicar la orientación EXIF. */
  ancho: number
  alto: number
  tamanos: Record<Tamano, Buffer>
}

/**
 * Orientaciones EXIF 5 a 8: la imagen está girada 90 o 270 grados, y el ancho y el alto
 * que guarda el archivo están intercambiados respecto de como se ve.
 */
const ORIENTACIONES_GIRADAS = new Set([5, 6, 7, 8])

/**
 * Endereza la foto según EXIF, quita todos sus metadatos y la reduce a WebP en tres
 * anchos sin agrandarla. Con `failOn: 'error'` se toleran las advertencias del decodificador,
 * que aparecen en JPEG de celular perfectamente legibles; los errores, incluidos los archivos
 * truncados, se convierten en FotoInvalida.
 */
export async function procesarFoto(entrada: Buffer): Promise<FotoProcesada> {
  if (entrada.byteLength > MAX_BYTES) {
    throw new FotoInvalida('la foto supera los 4 MB')
  }
  try {
    const original = await sharp(entrada, { failOn: 'error' }).metadata()
    const girada = ORIENTACIONES_GIRADAS.has(original.orientation ?? 1)
    const base = sharp(entrada, { failOn: 'error' }).rotate()

    const tamanos = {} as Record<Tamano, Buffer>
    for (const tamano of TAMANOS) {
      tamanos[tamano] = await base
        .clone()
        .resize({ width: tamano, height: tamano, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: CALIDAD_WEBP })
        .toBuffer()
    }

    return {
      ancho: girada ? original.height! : original.width!,
      alto: girada ? original.width! : original.height!,
      tamanos,
    }
  } catch {
    throw new FotoInvalida('no se pudo leer la imagen')
  }
}

/**
 * Procesa y guarda las tres versiones de una foto nueva. Si alguna subida falla, borra las
 * que ya se guardaron, así no queda en el almacén una foto a medias.
 */
export async function subirFoto(
  entrada: Buffer,
  almacen: Almacen = obtenerAlmacen(),
): Promise<Omit<Foto, 'id' | 'orden' | 'alt'>> {
  const procesada = await procesarFoto(entrada)
  const carpeta = `obras/${randomUUID()}`
  const subidas: string[] = []
  try {
    for (const tamano of TAMANOS) {
      subidas.push(await almacen.guardar(`${carpeta}/${tamano}.webp`, procesada.tamanos[tamano]))
    }
  } catch (causa) {
    await almacen.borrar(subidas).catch(() => undefined)
    throw causa
  }
  const [url480, url960, url1800] = subidas
  return { ancho: procesada.ancho, alto: procesada.alto, url480, url960, url1800 }
}

/** Borra los tres tamaños de cada foto. Sin fotos no toca el almacén. */
export async function borrarFotos(fotos: Foto[], almacen: Almacen = obtenerAlmacen()): Promise<void> {
  const urls = fotos.flatMap((f) => [f.url480, f.url960, f.url1800])
  if (urls.length > 0) await almacen.borrar(urls)
}
