'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { obtenerDb } from '@/db/conexion'
import {
  buscarPorId,
  cambiarObra,
  eliminarObra,
  registrarVenta,
  ObraInexistente,
} from '@/db/obras'
import { leerPrecio } from '@/dominio/precio'
import { borrarFotos } from '@/fotos/procesar'
import { secretoSesion } from '@/sesion/cookie'
import { verificarClave } from '@/sesion/clave'
import { abrirSesion, cerrarSesion } from '@/sesion/exigir'
import { limpiarFallos, origenDeIngreso, reservarIntento } from '@/sesion/limite'
import { DatosInvalidos, protegida } from './protegida'
import { MENSAJE_ERROR, fallo, type Resultado } from './resultado'

// Una Server Action es un punto de entrada público: cada argumento se valida aquí, con su
// forma exacta, antes de usarse.
const Id = z.uuid()
const TextoPrecio = z.string().max(40)
const Estado = z.enum(['disponible', 'por_encargo', 'vendida'])
const Visible = z.boolean()
const Clave = z.string().min(1).max(256)

function leer<T>(esquema: z.ZodType<T>, valor: unknown, mensaje: string): T {
  const analizado = esquema.safeParse(valor)
  if (!analizado.success) throw new DatosInvalidos(mensaje)
  return analizado.data
}

/** Un id de otra forma no puede ser de una obra existente: se trata como obra que ya no está. */
const idDeObra = (valor: unknown) => {
  const analizado = Id.safeParse(valor)
  if (!analizado.success) throw new ObraInexistente(String(valor).slice(0, 40))
  return analizado.data
}

const MENSAJE_CLAVE_ERRONEA = 'Esa clave no es. Probá de nuevo.'
const MENSAJE_PAUSA = 'Demasiados intentos. Probá de nuevo en 15 minutos.'

/**
 * Ingreso con la clave única. Orden: reservar el intento, verificar la clave, limpiar los
 * fallos y abrir la sesión. Un intento reservado cuenta aunque la clave sea correcta hasta
 * que se limpia.
 */
export async function ingresar(clave: string): Promise<Resultado> {
  try {
    const texto = Clave.safeParse(clave)
    if (!texto.success) return fallo('datos', 'Escribí tu clave.')

    const hash = process.env.CLAVE_HASH
    if (!hash) throw new Error('Falta la variable de entorno CLAVE_HASH')
    secretoSesion()

    const db = await obtenerDb()
    const origen = origenDeIngreso(await headers())
    if (!(await reservarIntento(db, origen, new Date()))) return fallo('datos', MENSAJE_PAUSA)
    if (!(await verificarClave(texto.data, hash))) return fallo('datos', MENSAJE_CLAVE_ERRONEA)
    await limpiarFallos(db, origen)
    await abrirSesion()
    return { ok: true }
  } catch (error) {
    console.error('[panel] Falló el ingreso', error)
    return fallo('error', MENSAJE_ERROR)
  }
}

export async function salir(): Promise<void> {
  await cerrarSesion()
  redirect('/panel/ingresar')
}

export async function guardarPrecio(id: string, texto: string): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeObra(id)
    const precio = leerPrecio(leer(TextoPrecio, texto, 'Escribí el precio en pesos, por ejemplo 45.000.'))
    await cambiarObra(await obtenerDb(), idValido, { precio })
  })
}

export async function guardarEstado(id: string, estado: z.infer<typeof Estado>): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeObra(id)
    const nuevo = leer(Estado, estado, 'Elegí uno de los estados de la lista.')
    await cambiarObra(await obtenerDb(), idValido, { estado: nuevo })
  })
}

export async function guardarVisible(id: string, visible: boolean): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeObra(id)
    const valor = leer(Visible, visible, 'No se entendió si la obra va visible u oculta.')
    await cambiarObra(await obtenerDb(), idValido, { visible: valor })
  })
}

/** Descuenta una pieza y cuenta qué pasó. Repetida sobre una obra vendida no cambia nada. */
export async function venderUnaObra(id: string): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeObra(id)
    const db = await obtenerDb()
    const antes = await buscarPorId(db, idValido)
    if (!antes) throw new ObraInexistente(idValido)
    if (antes.estado === 'por_encargo') {
      throw new DatosInvalidos('Esa obra es por encargo: no tiene piezas para descontar.')
    }
    const obra = await registrarVenta(db, idValido)
    if (obra.estado !== 'disponible') return 'Quedó como vendida.'
    const quedan = obra.stock ?? 1
    return quedan === 1 ? 'Queda 1.' : `Quedan ${quedan}.`
  })
}

/**
 * Elimina la obra y sus fotos. Si el almacén no puede borrar los archivos, la obra queda
 * eliminada igual: son archivos sin referencia y el fallo sólo se registra.
 */
export async function borrarObra(id: string): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeObra(id)
    const fotosDeLaObra = await eliminarObra(await obtenerDb(), idValido)
    try {
      await borrarFotos(fotosDeLaObra)
    } catch (error) {
      console.error('[panel] La obra se eliminó pero no se pudieron borrar sus fotos', error)
    }
  })
}
