import { NextResponse } from 'next/server'
import { obtenerDb } from '@/db/conexion'
import { agregarFoto, quitarFotosSueltas } from '@/db/obras'
import { borrarFotos, FotoInvalida, subirFoto } from '@/fotos/procesar'
import { obtenerAlmacen } from '@/fotos/almacen'
import { SesionVencida, exigirSesion } from '@/sesion/exigir'

/** Tope de la foto: Vercel limita el cuerpo de una función a 4,5 MB. */
const MAX_FOTO = 4 * 1024 * 1024
/** Margen del multipart (separadores y cabeceras) sobre el tope de la foto. */
const MARGEN_CUERPO = 64 * 1024
const HORAS_SUELTAS = 24

const responder = (estado: number, mensaje: string) => NextResponse.json({ mensaje }, { status: estado })
const demasiadoGrande = () => responder(413, 'La foto pesa más de 4 MB. Probá con otra o más chica.')

/** Lee el cuerpo hasta `maximo` bytes; devuelve null si lo supera, sin seguir leyendo. */
async function leerCuerpo(peticion: Request, maximo: number): Promise<Uint8Array | null> {
  if (!peticion.body) return new Uint8Array()
  const lector = peticion.body.getReader()
  const partes: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.byteLength
    if (total > maximo) {
      await lector.cancel()
      return null
    }
    partes.push(value)
  }
  return Buffer.concat(partes)
}

/**
 * Sube una foto: recibe multipart con el campo `foto`, la procesa y la guarda sin obra hasta
 * que se guarda el formulario que la incluye. Responde la Foto, o 401 sin sesión, 413 si
 * pesa de más y 422 si no es una imagen utilizable. Verifica la sesión antes de leer el
 * cuerpo. Cada subida limpia las fotos sueltas de más de 24 horas.
 */
export async function POST(peticion: Request): Promise<Response> {
  try {
    await exigirSesion()
  } catch (error) {
    if (error instanceof SesionVencida) return responder(401, 'Tu sesión venció. Entrá de nuevo.')
    console.error('[panel] No se pudo verificar la sesión al subir una foto', error)
    return responder(500, 'No se pudo subir la foto. Probá de nuevo.')
  }

  try {
    const declarado = Number(peticion.headers.get('content-length'))
    if (Number.isFinite(declarado) && declarado > MAX_FOTO + MARGEN_CUERPO) return demasiadoGrande()

    const cuerpo = await leerCuerpo(peticion, MAX_FOTO + MARGEN_CUERPO)
    if (cuerpo === null) return demasiadoGrande()

    let archivo: FormDataEntryValue | null
    try {
      const partes = await new Response(cuerpo as BodyInit, {
        headers: { 'content-type': peticion.headers.get('content-type') ?? '' },
      }).formData()
      const todas = partes.getAll('foto')
      archivo = todas.length === 1 ? todas[0] : null
    } catch {
      archivo = null
    }
    if (archivo === null || typeof archivo === 'string') {
      return responder(422, 'No llegó la foto. Probá de nuevo.')
    }
    if (archivo.size > MAX_FOTO) return demasiadoGrande()

    const db = await obtenerDb()
    const almacen = obtenerAlmacen()
    let subida
    try {
      subida = await subirFoto(Buffer.from(await archivo.arrayBuffer()), almacen)
    } catch (error) {
      if (error instanceof FotoInvalida) {
        return responder(422, 'Esa imagen no se pudo usar. Probá con otra foto (JPG, PNG o WebP).')
      }
      throw error
    }
    let foto
    try {
      foto = await agregarFoto(db, subida)
    } catch (error) {
      await almacen.borrar([subida.url480, subida.url960, subida.url1800]).catch(() => undefined)
      throw error
    }

    try {
      const antes = new Date(Date.now() - HORAS_SUELTAS * 3600 * 1000)
      await borrarFotos(await quitarFotosSueltas(db, antes), almacen)
    } catch (error) {
      console.error('[panel] No se pudieron limpiar las fotos sueltas', error)
    }
    return NextResponse.json(foto)
  } catch (error) {
    console.error('[panel] Falló la subida de una foto', error)
    return responder(500, 'No se pudo subir la foto. Probá de nuevo.')
  }
}
