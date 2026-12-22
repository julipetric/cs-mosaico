/** Proporción de una foto de 3:4, la más común: mide cuánto entra en una fila. */
const TRES_CUARTOS = 0.75

/** Un ancho de pantalla de `GrillaObras.module.css`, con las densidades de fila que admite. */
interface Tramo {
  /** Ancho de la grilla, en píxeles, en puntos representativos del tramo. */
  anchos: number[]
  hueco: number
  /** Fotos de 3:4 por fila; la primera es la preferida. */
  densidades: number[]
}

export const TRAMOS = {
  celular: { anchos: [320, 350, 390], hueco: 12, densidades: [2, 2.3, 1.8, 2.6] },
  tableta: { anchos: [700, 800, 940], hueco: 16, densidades: [3, 3.3, 2.7, 3.6] },
  portatil: { anchos: [960, 1080, 1190], hueco: 16, densidades: [4, 4.4, 3.6, 4.8] },
  escritorio: { anchos: [1210, 1360, 1600, 1800], hueco: 16, densidades: [5, 5.5, 4.5, 4] },
} satisfies Record<string, Tramo>

/** Mejora mínima para apartarse de la densidad preferida. */
const MEJORA = 0.12
/** Ancho mínimo de la pieza de cierre, en píxeles. */
const CIERRE_MINIMO = 144

/** Reparte como lo hace la grilla: cada foto entra en la fila mientras haya lugar. */
function repartir(proporciones: number[], ancho: number, hueco: number, densidad: number, cierre: boolean) {
  const alto = (ancho - (densidad - 1) * hueco) / (densidad * TRES_CUARTOS) - 1
  const piezas = proporciones.map((p) => ({ ancho: p * alto, foto: true }))
  if (cierre) piezas.push({ ancho: Math.max(CIERRE_MINIMO, alto / 2), foto: false })
  const filas: { usado: number; fotos: number; anchoFotos: number }[] = []
  for (const pieza of piezas) {
    let fila = filas[filas.length - 1]
    if (!fila || fila.usado + hueco + pieza.ancho > ancho) {
      fila = { usado: -hueco, fotos: 0, anchoFotos: 0 }
      filas.push(fila)
    }
    fila.usado += hueco + pieza.ancho
    if (pieza.foto) {
      fila.fotos += 1
      fila.anchoFotos += pieza.ancho
    }
  }
  return filas
}

/** De 0 a 1: cuánto ocupan las fotos de la última fila, menos las filas que quedan de una sola. */
function puntaje(proporciones: number[], tramo: Tramo, densidad: number, cierre: boolean): number {
  const puntos = tramo.anchos.map((ancho) => {
    const filas = repartir(proporciones, ancho, tramo.hueco, densidad, cierre)
    const ultima = filas[filas.length - 1]
    const solas = filas.slice(0, -1).filter((f) => f.fotos === 1).length
    return Math.min(1, ultima.anchoFotos / ancho) - (0.5 * solas) / filas.length
  })
  return puntos.reduce((suma, p) => suma + p, 0) / puntos.length
}

/**
 * Cuántas fotos de 3:4 entran por fila para que la última no quede con una obra suelta ni con la
 * pieza de cierre sola. Se elige entre densidades cercanas, que casi no cambian el tamaño de las
 * fotos, y sólo se deja la preferida cuando otra completa bastante mejor la última fila.
 */
export function densidadDeFilas(proporciones: number[], tramo: Tramo, cierre = false): number {
  const [preferida, ...otras] = tramo.densidades
  if (proporciones.length === 0) return preferida
  let mejor = { densidad: preferida, puntos: puntaje(proporciones, tramo, preferida, cierre) }
  for (const densidad of otras) {
    const puntos = puntaje(proporciones, tramo, densidad, cierre)
    if (puntos > mejor.puntos + MEJORA) mejor = { densidad, puntos }
  }
  return mejor.densidad
}
