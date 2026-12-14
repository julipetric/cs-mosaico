'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { z } from 'zod'
import { obtenerDb } from '@/db/conexion'
import {
  CategoriaConObras,
  CategoriaDuplicada,
  CategoriaInexistente,
  NombreDeCategoriaInvalido,
  agregarCategoria as altaDeCategoria,
  buscarPorId,
  cambiarObra,
  crearObra,
  editarCategoria,
  editarObra,
  eliminarCategoria,
  eliminarObra,
  FotoInvalida as FotoDeOtraObra,
  listarCategorias,
  registrarVenta,
  ObraInexistente,
  type DatosObra,
} from '@/db/obras'
import type { Foto } from '@/dominio/obra'
import { leerPrecio } from '@/dominio/precio'
import { borrarFotos } from '@/fotos/procesar'
import { secretoSesion } from '@/sesion/cookie'
import { verificarClave } from '@/sesion/clave'
import { abrirSesion, cerrarSesion } from '@/sesion/exigir'
import { limpiarFallos, origenDeIngreso, reservarIntento } from '@/sesion/limite'
import { EsquemaCategoria, EsquemaFormulario, erroresPorCampo, type FormularioObra } from './formulario'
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
 * Borra los archivos de las fotos una vez enviada la respuesta, para que ni la invalidación
 * de la caché ni la persona esperen al almacén. Un fallo sólo se registra: quedan archivos
 * sin referencia y la acción ya terminó bien.
 */
function borrarArchivosDespues(quitadas: Foto[], mensaje: string): void {
  if (quitadas.length === 0) return
  after(async () => {
    try {
      await borrarFotos(quitadas)
    } catch (error) {
      console.error(mensaje, error)
    }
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
    borrarArchivosDespues(
      fotosDeLaObra,
      '[panel] La obra se eliminó pero no se pudieron borrar sus fotos',
    )
  })
}

const MENSAJE_REVISAR = 'Revisá lo marcado en el formulario.'
const MENSAJE_FORMULARIO_ILEGIBLE = 'No se entendió lo que se envió. Recargá la página y probá de nuevo.'

/**
 * Crea la obra (`id` nulo) o edita la existente. Valida todo el formulario y devuelve los
 * errores por campo. Las fotos listadas pasan a ser las de la obra, en ese orden: deben ser
 * sueltas o ya suyas. Una categoría nueva se crea en la misma transacción que la obra. Los
 * archivos de las fotos quitadas se borran una vez confirmado el cambio; si el almacén
 * falla, el guardado sigue siendo correcto.
 */
export async function guardarObra(id: string | null, formulario: FormularioObra): Promise<Resultado> {
  return protegida(async () => {
    const idValido = id === null ? null : idDeObra(id)
    const analizado = EsquemaFormulario.safeParse(formulario)
    if (!analizado.success) {
      const campos = erroresPorCampo(analizado.error)
      if (Object.keys(campos).length === 0) throw new DatosInvalidos(MENSAJE_FORMULARIO_ILEGIBLE)
      throw new DatosInvalidos(MENSAJE_REVISAR, campos)
    }
    const f = analizado.data
    const db = await obtenerDb()

    if (f.categoriaId !== '' && !(await listarCategorias(db)).some((c) => c.id === f.categoriaId)) {
      throw new DatosInvalidos(MENSAJE_REVISAR, {
        categoria: 'Esa categoría ya no existe. Elegí otra de la lista.',
      })
    }

    const datos: DatosObra = {
      titulo: f.titulo,
      categoriaId: f.categoriaId,
      categoriaNueva: f.categoriaId === '' ? f.categoriaNueva : undefined,
      descripcion: f.descripcion === '' ? null : f.descripcion,
      medidas: f.medidas === '' ? null : f.medidas,
      tiempoEncargo: f.tiempoEncargo === '' ? null : f.tiempoEncargo,
      ambiente: f.ambiente === '' ? null : f.ambiente,
      precio: leerPrecio(f.precio),
      estado: f.estado,
      stock: f.stock,
      destacada: f.destacada,
      visible: f.visible,
      fotoIds: f.fotoIds,
    }

    let obra
    let quitadas: Awaited<ReturnType<typeof editarObra>>['fotosQuitadas'] = []
    try {
      if (idValido === null) {
        obra = await crearObra(db, datos)
      } else {
        ;({ obra, fotosQuitadas: quitadas } = await editarObra(db, idValido, datos))
      }
    } catch (error) {
      if (error instanceof FotoDeOtraObra) {
        console.error('[panel] Fotos inválidas al guardar una obra', error)
        // Una foto suelta se limpia pasadas 24 horas: con un editor abierto tanto tiempo puede
        // haber desaparecido. Cada foto afectada lleva su propio mensaje.
        const porFoto = Object.fromEntries(
          error.ids.map((id) => [`foto:${id}`, 'Esta foto ya no está disponible. Quitala y volvé a subirla.']),
        )
        throw new DatosInvalidos(MENSAJE_REVISAR, {
          fotos: 'Alguna foto ya no está disponible. Quitala y volvé a subirla.',
          ...porFoto,
        })
      }
      throw error
    }

    borrarArchivosDespues(
      quitadas,
      '[panel] La obra se guardó pero no se pudieron borrar las fotos quitadas',
    )
    return { id: obra.id }
  })
}

const MENSAJE_CATEGORIA_INEXISTENTE = 'Esa categoría ya no está. Recargá la lista.'
const MAXIMO_NOMBRE_CATEGORIA = 40
const NombreCategoria = z.string().trim().min(1).max(MAXIMO_NOMBRE_CATEGORIA)

function leerNombreCategoria(valor: unknown): string {
  if (typeof valor === 'string' && valor.trim().length > MAXIMO_NOMBRE_CATEGORIA) {
    throw new DatosInvalidos(`El nombre puede tener hasta ${MAXIMO_NOMBRE_CATEGORIA} letras.`)
  }
  return leer(NombreCategoria, valor, 'Escribí el nombre de la categoría.')
}

/** Un id de otra forma no puede ser de una categoría existente. */
const idDeCategoria = (valor: unknown) => leer(Id, valor, MENSAJE_CATEGORIA_INEXISTENTE)

/** Traduce los errores de las categorías a mensajes para mostrar tal cual. */
async function conMensajesDeCategoria<T>(trabajo: () => Promise<T>): Promise<T> {
  try {
    return await trabajo()
  } catch (error) {
    if (error instanceof CategoriaDuplicada) {
      throw new DatosInvalidos(`Ya existe una categoría llamada «${error.existente.nombre}».`)
    }
    if (error instanceof NombreDeCategoriaInvalido) {
      throw new DatosInvalidos('El nombre necesita al menos una letra o un número.')
    }
    if (error instanceof CategoriaInexistente) {
      throw new DatosInvalidos(MENSAJE_CATEGORIA_INEXISTENTE)
    }
    throw error
  }
}

/** Agrega una categoría. Un nombre que ya existe, sin distinguir mayúsculas ni tildes, es un error. */
export async function agregarCategoria(nombre: string): Promise<Resultado> {
  return protegida(async () => {
    const limpio = leerNombreCategoria(nombre)
    const db = await obtenerDb()
    await conMensajesDeCategoria(() => altaDeCategoria(db, limpio))
  })
}

/**
 * Guarda nombre, descripción, medidas y tiempo de encargo de una categoría. Su enlace en el
 * sitio sigue al nombre y sus obras la acompañan. Un detalle vacío queda sin valor.
 */
export async function guardarCategoria(
  id: string,
  datos: { nombre: string; descripcion: string; medidas: string; tiempoEncargo: string },
): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeCategoria(id)
    const analizado = EsquemaCategoria.safeParse(datos)
    if (!analizado.success) {
      const campos = erroresPorCampo(analizado.error)
      const [primero] = Object.values(campos)
      if (primero === undefined) throw new DatosInvalidos(MENSAJE_FORMULARIO_ILEGIBLE)
      throw new DatosInvalidos(primero, campos)
    }
    const { nombre, descripcion, medidas, tiempoEncargo } = analizado.data
    const detalles = {
      nombre: leerNombreCategoria(nombre),
      descripcion: descripcion === '' ? null : descripcion,
      medidas: medidas === '' ? null : medidas,
      tiempoEncargo: tiempoEncargo === '' ? null : tiempoEncargo,
    }
    const db = await obtenerDb()
    await conMensajesDeCategoria(() => editarCategoria(db, idValido, detalles))
  })
}

/** Borra una categoría sin obras. Con obras, visibles u ocultas, no borra nada y lo explica. */
export async function borrarCategoria(id: string): Promise<Resultado> {
  return protegida(async () => {
    const idValido = idDeCategoria(id)
    const db = await obtenerDb()
    try {
      await conMensajesDeCategoria(() => eliminarCategoria(db, idValido))
    } catch (error) {
      if (!(error instanceof CategoriaConObras)) throw error
      const nombre = (await listarCategorias(db)).find((c) => c.id === idValido)?.nombre ?? 'La categoría'
      const obras = error.cantidad === 1 ? '1 obra' : `${error.cantidad} obras`
      throw new DatosInvalidos(
        `No se puede borrar «${nombre}»: tiene ${obras}. Pasalas a otra categoría o eliminalas primero.`,
      )
    }
  })
}
