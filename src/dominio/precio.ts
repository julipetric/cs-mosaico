/** Tope de la columna entera de la base, con margen. */
const PRECIO_MAXIMO = 999_999_999

/** Precio ingresado con un valor que no es un entero positivo de pesos hasta el tope. */
export class PrecioInvalido extends Error {
  constructor(texto: string) {
    super(`El precio «${texto}» no es un monto válido en pesos`)
    this.name = 'PrecioInvalido'
  }
}

/** Los precios son enteros en pesos argentinos; el separador de miles es el punto. */
export function formatearPrecio(n: number): string {
  return `$ ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(n)}`
}

/**
 * Lee lo que escribe Ceci en el campo de precio. Acepta el número pelado, con puntos
 * de miles y con o sin el signo de pesos. El campo vacío significa "sin precio"; un texto
 * sin dígitos, como un "$" solo, no es un precio.
 */
export function leerPrecio(texto: string): number | null {
  const escrito = texto.trim()
  if (escrito === '') return null
  const limpio = escrito.replace(/^\$\s*/, '')
  if (!/^(\d{1,3}(\.\d{3})+|\d+)$/.test(limpio)) throw new PrecioInvalido(texto)
  const monto = Number(limpio.replace(/\./g, ''))
  if (monto < 1 || monto > PRECIO_MAXIMO) throw new PrecioInvalido(texto)
  return monto
}
