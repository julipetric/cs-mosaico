/**
 * Estado de la entrada de historial que el editor agrega mientras hay cambios sin guardar.
 * Con ella puesta, el botón Atrás del navegador (o el gesto del celular) vuelve a la entrada
 * del propio editor en vez de salir de la página, y eso permite preguntar antes de salir.
 * `retirando`: se pidió volver atrás para quitarla y falta que el navegador lo confirme.
 */
export type Centinela = 'ausente' | 'puesto' | 'retirando'

/**
 * Qué hacer ante un `popstate`:
 * - `preguntar`: se volvió desde la entrada agregada; la página sigue donde estaba y se pide
 *   confirmación antes de salir.
 * - `tragar`: es el retroceso que quita la entrada agregada; el router no debe enterarse.
 * - `dejar-pasar`: es una navegación normal y la maneja el router.
 */
export type Accion = 'preguntar' | 'tragar' | 'dejar-pasar'

export function alRetroceder(
  centinela: Centinela,
  saliendo: boolean,
  entradaMarcada: boolean,
): { accion: Accion; centinela: Centinela } {
  if (saliendo) return { accion: 'dejar-pasar', centinela: 'ausente' }
  if (centinela === 'retirando') return { accion: 'tragar', centinela: 'ausente' }
  if (entradaMarcada) return { accion: 'dejar-pasar', centinela: 'puesto' }
  if (centinela === 'puesto') return { accion: 'preguntar', centinela: 'ausente' }
  return { accion: 'dejar-pasar', centinela }
}
