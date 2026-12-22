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
  tableta: { anchos: [700, 754, 800, 940], hueco: 16, densidades: [3, 3.3, 2.7, 3.6, 4, 2.4, 4.6, 5.2] },
  portatil: { anchos: [960, 1080, 1190], hueco: 16, densidades: [4, 4.4, 3.6, 4.8, 5.4, 6, 6.8] },
  escritorio: {
    anchos: [1210, 1360, 1600, 1800],
    hueco: 16,
    densidades: [5, 5.5, 4.5, 4, 6, 6.6, 7.4],
  },
} satisfies Record<string, Tramo>

/** Mejora mínima para apartarse de la densidad preferida. */
const MEJORA = 0.12
/** Ancho mínimo de la pieza de cierre, en píxeles. */
const CIERRE_MINIMO = 144
/** Crecimiento de la pieza de cierre frente al de una foto cuadrada: 5 contra 10 en la hoja de estilos. */
const CIERRE_CRECE = 0.5
/** Cuánto puede apartarse una fila del alto preferido antes de restar puntos. */
const ALTO_MAXIMO = 1.35
const ALTO_MINIMO = 0.7

interface Fila {
  /** Posición de sus fotos en la lista. */
  fotos: number[]
  /** Suma de las proporciones de sus fotos. */
  suma: number
  /** Alto con que se ven sus fotos, en píxeles. */
  alto: number
}

/** Alto base de las filas de una densidad: el `--alto-fila` de la hoja de estilos. */
function altoBase(ancho: number, hueco: number, densidad: number): number {
  return (ancho - (densidad - 1) * hueco) / (densidad * TRES_CUARTOS) - 1
}

/**
 * Reparte como lo hace la grilla: cada foto entra en la fila mientras haya lugar, y la fila crece
 * hasta llenar el ancho. La última conserva el alto base, salvo que la complete la pieza de cierre,
 * que se reparte con las fotos el lugar que sobra.
 */
function repartir(
  proporciones: number[],
  ancho: number,
  hueco: number,
  densidad: number,
  cierre: boolean,
): Fila[] {
  const base = altoBase(ancho, hueco, densidad)
  const filas: (Fila & { usado: number; conCierre: boolean })[] = []
  const agregar = (anchoPieza: number, foto?: number) => {
    let fila = filas[filas.length - 1]
    if (!fila || fila.usado + hueco + anchoPieza > ancho) {
      fila = { fotos: [], suma: 0, alto: base, usado: -hueco, conCierre: false }
      filas.push(fila)
    }
    fila.usado += hueco + anchoPieza
    if (foto === undefined) {
      fila.conCierre = true
    } else {
      fila.fotos.push(foto)
      fila.suma += proporciones[foto]
    }
  }
  proporciones.forEach((p, i) => agregar(p * base, i))
  if (cierre) agregar(Math.max(CIERRE_MINIMO, base / 2))

  filas.forEach((fila, i) => {
    if (fila.suma === 0) return
    const libre = ancho - fila.usado
    const ultima = i === filas.length - 1
    if (fila.conCierre) fila.alto = base + libre / (fila.suma + CIERRE_CRECE)
    else if (!ultima || cierre || libre < 0) fila.alto = base + libre / fila.suma
  })
  return filas
}

/**
 * Hasta 1: cuánto ocupan las fotos de la última fila, menos lo que restan las filas de una sola
 * obra y las que quedan mucho más altas o más bajas que las de la densidad preferida.
 */
function puntaje(proporciones: number[], tramo: Tramo, densidad: number, cierre: boolean): number {
  const puntos = tramo.anchos.map((ancho) => {
    const filas = repartir(proporciones, ancho, tramo.hueco, densidad, cierre)
    const conFotos = filas.filter((f) => f.fotos.length > 0)
    const ultima = filas[filas.length - 1]
    const solas = filas.slice(0, -1).filter((f) => f.fotos.length === 1).length
    const preferido = altoBase(ancho, tramo.hueco, tramo.densidades[0])
    const masAlta = Math.max(...conFotos.map((f) => f.alto)) / preferido
    const masBaja = Math.min(...conFotos.map((f) => f.alto)) / preferido
    return (
      Math.min(1, (ultima.suma * ultima.alto) / ancho) -
      (0.5 * solas) / filas.length -
      Math.max(0, masAlta - ALTO_MAXIMO) -
      Math.max(0, ALTO_MINIMO - masBaja)
    )
  })
  return puntos.reduce((suma, p) => suma + p, 0) / puntos.length
}

/**
 * Cuántas fotos de 3:4 entran por fila para que la última no quede con una obra suelta, ni con la
 * pieza de cierre sola, ni con una foto mucho más grande que las demás. Se elige entre densidades
 * cercanas y sólo se deja la preferida cuando otra resulta bastante mejor.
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

/** Fracción del ancho de la grilla que llega a ocupar cada foto dentro del tramo. */
export function anchosDeFotos(
  proporciones: number[],
  tramo: Tramo,
  densidad: number,
  cierre = false,
): number[] {
  const fracciones = proporciones.map(() => 0)
  for (const ancho of tramo.anchos) {
    for (const { fotos, alto } of repartir(proporciones, ancho, tramo.hueco, densidad, cierre)) {
      for (const i of fotos) {
        fracciones[i] = Math.max(fracciones[i], Math.min(1, (proporciones[i] * alto) / ancho))
      }
    }
  }
  return fracciones
}
