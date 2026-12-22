/**
 * Geometría de las composiciones de teselas grandes. Todo es determinista: el mismo pedido da
 * siempre el mismo dibujo, así el HTML prerenderizado y el del navegador coinciden.
 */

/** Pieza de una composición, en porcentajes del contenedor. */
export interface Pieza {
  izquierda: number
  arriba: number
  ancho: number
  alto: number
  /** Valor de `clip-path` relativo a la caja de la pieza: cuatro vértices, en sentido horario. */
  corte: string
  /** Dónde empieza el borde de abajo, en porcentaje del ancho de la caja: ahí se apoya el rótulo. */
  apoyo: number
}

/** Peso de cada pieza dentro de su fila; las filas se turnan para que los cortes no se alineen. */
const PESOS = [
  [1.28, 0.92, 1.1],
  [0.94, 1.24, 1.02],
  [1.1, 0.96, 1.26],
]

/** Inclinación de cada separador, en puntos del ancho, y de cada línea entre filas, del alto de fila. */
const SESGO_SEPARADOR = [2.6, -2.2, -2.8, 2.4]
const SESGO_FILA = [-7, 6, -5, 7]

const redondear = (n: number) => Math.round(n * 100) / 100

/** Reparte `total` piezas en filas de hasta `columnas`, con las filas más llenas arriba. */
export function repartirEnFilas(total: number, columnas: number): number[] {
  if (total <= 0) return []
  const filas = Math.ceil(total / columnas)
  const base = Math.floor(total / filas)
  const resto = total % filas
  return Array.from({ length: filas }, (_, i) => base + (i < resto ? 1 : 0))
}

/**
 * Parte un rectángulo en `total` cuadriláteros irregulares que encajan entre sí. Las piezas
 * vecinas comparten sus vértices, de modo que la junta queda pareja al achicarlas a todas por
 * igual. Los bordes exteriores son rectos y las piezas van de izquierda a derecha y de arriba
 * abajo, en el orden en que se listan.
 */
export function armarMosaico(total: number, columnas: number): Pieza[] {
  const filas = repartirEnFilas(total, columnas)
  const altoFila = 100 / Math.max(1, filas.length)

  /** Alto de la línea `n` (0 arriba, `filas.length` abajo) en la posición horizontal `x`. */
  const linea = (n: number, x: number) => {
    const y = n * altoFila
    if (n === 0 || n === filas.length) return y
    const sesgo = (SESGO_FILA[(n - 1) % SESGO_FILA.length] * altoFila) / 100
    return y + sesgo * (x / 50 - 1)
  }

  return filas.flatMap((cantidad, fila) => {
    const pesos = Array.from({ length: cantidad }, (_, i) => {
      const patron = PESOS[fila % PESOS.length]
      return patron[i % patron.length]
    })
    const suma = pesos.reduce((a, b) => a + b, 0)

    // Posición de cada separador arriba y abajo; los dos extremos son los bordes, sin sesgo.
    let acumulado = 0
    const separadores = [0, ...pesos].map((peso, i) => {
      acumulado += (peso / suma) * 100
      const sesgo =
        i === 0 || i === cantidad ? 0 : SESGO_SEPARADOR[(fila * 2 + i) % SESGO_SEPARADOR.length]
      return { arriba: acumulado + sesgo, abajo: acumulado - sesgo }
    })

    return pesos.map((_, i) => {
      const a = separadores[i]
      const b = separadores[i + 1]
      const vertices = [
        [a.arriba, linea(fila, a.arriba)],
        [b.arriba, linea(fila, b.arriba)],
        [b.abajo, linea(fila + 1, b.abajo)],
        [a.abajo, linea(fila + 1, a.abajo)],
      ]
      const xs = vertices.map(([x]) => x)
      const ys = vertices.map(([, y]) => y)
      const izquierda = Math.min(...xs)
      const arriba = Math.min(...ys)
      const ancho = Math.max(...xs) - izquierda
      const alto = Math.max(...ys) - arriba
      const puntos = vertices.map(
        ([x, y]) =>
          `${redondear(((x - izquierda) / ancho) * 100)}% ${redondear(((y - arriba) / alto) * 100)}%`,
      )
      return {
        izquierda: redondear(izquierda),
        arriba: redondear(arriba),
        ancho: redondear(ancho),
        alto: redondear(alto),
        corte: `polygon(${puntos.join(', ')})`,
        apoyo: redondear(((vertices[3][0] - izquierda) / ancho) * 100),
      }
    })
  })
}

/** Tesela de una rueda: vértices en un lienzo de 1000 × 1000 y anillo al que pertenece. */
export interface TeselaDeRueda {
  puntos: string
  anillo: number
}

/** Generador congruencial: una secuencia fija entre 0 y 1 a partir de la semilla. */
function azar(semilla: number): () => number {
  let estado = semilla
  return () => {
    estado = (estado * 1103515245 + 12345) % 2147483648
    return estado / 2147483648
  }
}

const CENTRO = 500
/** El último anillo pasa el borde: el recorte circular del contenedor lo termina. */
const RADIO = 512

/**
 * Teselas en anillos concéntricos, como se colocan alrededor de una figura en un mosaico
 * circular. Cada anillo tiene más piezas que el anterior para que todas midan parecido, y las
 * juntas verticales se corren de un anillo a otro.
 */
export function armarRueda(anillos: number, semilla = 7): TeselaDeRueda[] {
  const siguiente = azar(semilla)
  const espesor = RADIO / anillos
  const junta = 5
  return Array.from({ length: anillos }, (_, anillo) => {
    const cantidad = anillo === 0 ? 5 : Math.round(anillo * 6.1 + 3)
    const interior = anillo * espesor + (anillo === 0 ? 4 : junta / 2)
    const exterior = (anillo + 1) * espesor - junta / 2
    const giro = siguiente() * Math.PI
    const paso = (Math.PI * 2) / cantidad
    const cortes = Array.from({ length: cantidad }, () => (siguiente() - 0.5) * paso * 0.32)
    return Array.from({ length: cantidad }, (_, i): TeselaDeRueda => {
      const desde = giro + i * paso + cortes[i]
      const hasta = giro + (i + 1) * paso + cortes[(i + 1) % cantidad]
      const punto = (radio: number, angulo: number) =>
        `${Math.round(CENTRO + radio * Math.cos(angulo))},${Math.round(CENTRO + radio * Math.sin(angulo))}`
      const margenInterior = junta / 2 / Math.max(interior, 1)
      const margenExterior = junta / 2 / exterior
      return {
        anillo,
        puntos: [
          punto(interior, desde + margenInterior),
          punto(exterior, desde + margenExterior),
          punto(exterior + siguiente() * 3, (desde + hasta) / 2),
          punto(exterior, hasta - margenExterior),
          punto(interior, hasta - margenInterior),
        ].join(' '),
      }
    })
  }).flat()
}
