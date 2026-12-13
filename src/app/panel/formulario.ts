import { z } from 'zod'
import type { Estado } from '@/dominio/obra'
import { PrecioInvalido, leerPrecio } from '@/dominio/precio'

/** Límites del formulario de obra; los usan el editor y la validación del servidor. */
export const LIMITES = {
  titulo: 120,
  medidas: 80,
  descripcion: 2000,
  categoriaNueva: 40,
  fotos: 10,
  stockMaximo: 999,
} as const

export const MENSAJE_MAXIMO_FOTOS = `Podés subir hasta ${LIMITES.fotos} fotos por obra.`

/**
 * Lo que envía el editor. `categoriaId` es la categoría elegida; si va vacío, la obra usa
 * `categoriaNueva`. `precio` es el texto tal como se escribió y `fotoIds` las fotos en orden,
 * la primera es la principal.
 */
export interface FormularioObra {
  titulo: string
  categoriaId: string
  categoriaNueva: string
  estado: Estado
  precio: string
  stock: number | null
  medidas: string
  descripcion: string
  destacada: boolean
  visible: boolean
  fotoIds: string[]
}

const texto = (maximo: number, vacio: string | null, largo: string) => {
  const base = z.string({ error: 'Escribí texto en este campo.' }).trim()
  const acotado = base.max(maximo, { error: largo })
  return vacio === null ? acotado : acotado.min(1, { error: vacio })
}

/** Campo del formulario al que corresponde cada propiedad con error. */
const CAMPO_DE: Record<string, string> = {
  categoriaId: 'categoria',
  categoriaNueva: 'categoria',
  fotoIds: 'fotos',
}

export const EsquemaFormulario = z
  .object({
    titulo: texto(LIMITES.titulo, 'Escribí el título de la obra.', `El título puede tener hasta ${LIMITES.titulo} caracteres.`),
    categoriaId: z.union([z.literal(''), z.uuid()], { error: 'Elegí una categoría de la lista.' }),
    categoriaNueva: texto(
      LIMITES.categoriaNueva,
      null,
      `El nombre de la categoría puede tener hasta ${LIMITES.categoriaNueva} caracteres.`,
    ),
    estado: z.enum(['disponible', 'por_encargo', 'vendida'], { error: 'Elegí uno de los estados.' }),
    precio: z.string({ error: 'Escribí el precio en pesos, por ejemplo 45.000, o dejalo vacío.' }).max(40, {
      error: 'Escribí el precio en pesos, por ejemplo 45.000, o dejalo vacío.',
    }),
    stock: z
      .number({ error: `La cantidad va de 1 a ${LIMITES.stockMaximo}.` })
      .int({ error: `La cantidad va de 1 a ${LIMITES.stockMaximo}.` })
      .min(1, { error: `La cantidad va de 1 a ${LIMITES.stockMaximo}.` })
      .max(LIMITES.stockMaximo, { error: `La cantidad va de 1 a ${LIMITES.stockMaximo}.` })
      .nullable(),
    medidas: texto(LIMITES.medidas, null, `Las medidas pueden tener hasta ${LIMITES.medidas} caracteres.`),
    descripcion: texto(
      LIMITES.descripcion,
      null,
      `La descripción puede tener hasta ${LIMITES.descripcion} caracteres.`,
    ),
    destacada: z.boolean({ error: 'No se entendió si la obra es destacada.' }),
    visible: z.boolean({ error: 'No se entendió si la obra va visible.' }),
    fotoIds: z
      .array(z.uuid({ error: 'Alguna foto no es válida. Quitala y volvé a subirla.' }), {
        error: 'Subí al menos una foto.',
      })
      .min(1, { error: 'Subí al menos una foto.' })
      .max(LIMITES.fotos, { error: MENSAJE_MAXIMO_FOTOS })
      .refine((ids) => new Set(ids).size === ids.length, { error: 'Hay una foto repetida. Quitala.' }),
  })
  .superRefine((f, ctx) => {
    try {
      leerPrecio(f.precio)
    } catch (error) {
      if (!(error instanceof PrecioInvalido)) throw error
      ctx.addIssue({
        code: 'custom',
        path: ['precio'],
        message: 'Escribí el precio en pesos, por ejemplo 45.000, o dejalo vacío.',
      })
    }
    if (f.categoriaId === '' && !/[\p{L}\p{N}]/u.test(f.categoriaNueva)) {
      ctx.addIssue({
        code: 'custom',
        path: ['categoriaId'],
        message: 'Elegí una categoría o escribí el nombre de una nueva.',
      })
    }
  })

/** Primer mensaje de cada campo con error. Un valor que no es un objeto no tiene campos. */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {}
  for (const problema of error.issues) {
    const propiedad = problema.path[0]
    if (typeof propiedad !== 'string') continue
    const campo = CAMPO_DE[propiedad] ?? propiedad
    campos[campo] ??= problema.message
  }
  return campos
}
