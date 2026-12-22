// Genera `public/sitio/guarda.svg`: una cenefa de teselas cortadas a mano, en tres hiladas, que
// se repite sin costuras en horizontal sobre un fondo transparente. La semilla es fija: cada
// corrida produce el mismo dibujo.
//   node --import tsx scripts/guarda.ts
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ANCHO = 1200
const ALTO = 72
/** Ancho de la junta. Cada corte retira la mitad de cada una de las dos piezas que separa. */
const JUNTA = 3.1
const SEMILLA = 1711

const SALIDA = fileURLToPath(new URL('../public/sitio/guarda.svg', import.meta.url))

type Punto = [number, number]
type Pieza = Punto[]

/** Generador congruencial (mulberry32): valores entre 0 y 1, repetibles a partir de la semilla. */
function generador(semilla: number): () => number {
  let a = semilla
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const azar = generador(SEMILLA)
const entre = (min: number, max: number) => min + azar() * (max - min)

/*
 * Líneas entre hiladas: ondulan con un número entero de vueltas a lo ancho de la baldosa, así
 * que el borde derecho continúa en el izquierdo.
 */
const onda = (base: number, vueltas: number, fase: number) => (x: number) =>
  base +
  2.3 * Math.sin((2 * Math.PI * vueltas * x) / ANCHO + fase) +
  1.1 * Math.sin((2 * Math.PI * (vueltas * 2 + 1) * x) / ANCHO + fase * 2.7)

const LINEAS = [() => 0, onda(24.6, 4, 0.8), onda(47.6, 5, 3.9), () => ALTO]
const HILADAS = LINEAS.length - 1

/** Corte casi vertical: pasa por `(x, y)` y se inclina `caida` px en horizontal por cada px de alto. */
interface Corte {
  x: number
  y: number
  caida: number
}

const centroDe = (hilada: number) => (ALTO / HILADAS) * (hilada + 0.5)

/** Vértice donde un corte, corrido `margen` px hacia un lado, encuentra el borde de una hilada. */
function vertice(corte: Corte, linea: number, margen: number, lado: 'techo' | 'piso'): Punto {
  const exterior = linea === 0 || linea === HILADAS
  // El canto exterior de cada pieza queda a una altura propia, como al asentarlas a mano.
  const desvio = exterior ? entre(0.4, 2.6) : JUNTA / 2 + entre(-0.25, 0.25)
  const signo = lado === 'techo' ? 1 : -1
  let x = corte.x + margen
  let y = 0
  for (let i = 0; i < 4; i++) {
    y = LINEAS[linea](x) + signo * desvio
    x = corte.x + margen + corte.caida * (y - corte.y)
  }
  return [x, y]
}

/** Pieza entre dos cortes, desde la hilada `desde` hasta la hilada `hasta` inclusive. */
function pieza(izq: Corte, der: Corte, desde: number, hasta: number): Pieza {
  const medio = (c: Corte) => (JUNTA / 2) * Math.hypot(1, c.caida)
  return [
    vertice(izq, desde, medio(izq), 'techo'),
    vertice(der, desde, -medio(der), 'techo'),
    vertice(der, hasta + 1, -medio(der), 'piso'),
    vertice(izq, hasta + 1, medio(izq), 'piso'),
  ]
}

/** Parte de un polígono convexo que queda a un lado de la recta `ab`, separada media junta. */
function recortar(poligono: Pieza, a: Punto, b: Punto, signo: 1 | -1): Pieza {
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
  const distancia = ([x, y]: Punto) =>
    (signo * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]))) / largo - JUNTA / 2
  const salida: Pieza = []
  poligono.forEach((p, i) => {
    const q = poligono[(i + 1) % poligono.length]
    const dp = distancia(p)
    const dq = distancia(q)
    if (dp >= 0) salida.push(p)
    if (dp >= 0 !== dq >= 0) {
      const t = dp / (dp - dq)
      salida.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
  })
  return salida
}

const mezcla = (p: Punto, q: Punto, t: number): Punto => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]

/** Divide una pieza con un corte al sesgo: en dos trapecios o en dos triángulos. */
function partir(p: Pieza): Pieza[] {
  const [ti, td, bd, bi] = p
  const triangulos = azar() < 0.45
  const t = triangulos ? entre(0, 0.12) : entre(0.24, 0.4)
  const sube = azar() < 0.5
  const a = mezcla(ti, td, sube ? 1 - t : t)
  const b = mezcla(bi, bd, sube ? t : 1 - t)
  return [recortar(p, a, b, 1), recortar(p, a, b, -1)]
}

/*
 * Piezas altas: ocupan dos hiladas y están repartidas por tramos iguales de la baldosa. Los
 * cortes que las limitan son el punto de partida y de llegada de las hiladas que atraviesan.
 */
const ALTAS = 7
const altas = Array.from({ length: ALTAS }, (_, i) => {
  const desde = i % 2
  const y = (centroDe(desde) + centroDe(desde + 1)) / 2
  const x = (ANCHO / ALTAS) * (i + entre(0.2, 0.7))
  const izq = { x, y, caida: entre(-0.14, 0.14) }
  const der = { x: x + entre(21, 33), y, caida: izq.caida + entre(-0.1, 0.1) }
  return { desde, izq, der }
})

const piezas: Pieza[] = altas.map((a) => pieza(a.izq, a.der, a.desde, a.desde + 1))

/** Separación entre cortes consecutivos de una hilada: predominan las medianas. */
function paso(): number {
  const suerte = azar()
  if (suerte < 0.3) return entre(17.5, 25)
  if (suerte < 0.78) return entre(25, 38)
  return entre(40, 55)
}

/** Posiciones de los cortes de la hilada anterior: los de la siguiente no se alinean con ellos. */
let anteriores: number[] = []

for (let h = 0; h < HILADAS; h++) {
  const y = centroDe(h)
  const cortes: number[] = []
  const propias = altas
    .filter((a) => h === a.desde || h === a.desde + 1)
    .sort((a, b) => a.izq.x - b.izq.x)

  propias.forEach((alta, i) => {
    const sigue = propias[(i + 1) % propias.length]
    const vuelta = i + 1 === propias.length ? ANCHO : 0
    const inicio: Corte = alta.der
    const fin: Corte = { ...sigue.izq, x: sigue.izq.x + vuelta }
    const xEn = (c: Corte) => c.x + c.caida * (y - c.y)
    const tramo = xEn(fin) - xEn(inicio)

    // De varios repartos del tramo se toma el que menos encima sus cortes con los anteriores.
    let mejor: number[] = []
    let menorCosto = Infinity
    for (let intento = 0; intento < 60; intento++) {
      const pasos: number[] = []
      let suma = 0
      while (suma < tramo - 9) {
        pasos.push(paso())
        suma += pasos[pasos.length - 1]
      }
      const escala = tramo / suma
      let x = xEn(inicio)
      const xs = pasos.slice(0, -1).map((p) => (x += p * escala))
      const encimados = xs.filter((c) =>
        anteriores.some((a) => Math.abs(((c - a + ANCHO * 1.5) % ANCHO) - ANCHO / 2) < 7),
      ).length
      const costo = encimados * 10 + Math.abs(Math.log(escala)) * 20
      if (costo < menorCosto) [mejor, menorCosto] = [xs, costo]
    }

    let previo = inicio
    for (const x of [...mejor, xEn(fin)]) {
      const ultimo = x === xEn(fin)
      const corte = ultimo ? fin : { x, y, caida: entre(-0.27, 0.27) }
      cortes.push(x % ANCHO)
      const entera = pieza(previo, corte, h, h)
      const ancho = x - xEn(previo)
      if (ancho > 29 && azar() < 0.3) piezas.push(...partir(entera))
      else piezas.push(entera)
      previo = corte
    }
  })
  anteriores = cortes
}

/* Color */

interface Vidrio {
  hex: string
  /** Peso relativo en la cantidad de piezas. */
  peso: number
  /** Dos tonos de la misma familia se ven iguales: no van en piezas vecinas. */
  familia: string
}

const AZULES: Vidrio[] = [
  { hex: '#1b4db3', peso: 14, familia: 'cobalto' },
  { hex: '#2a62c9', peso: 11, familia: 'cobalto' },
  { hex: '#3f7fd1', peso: 11, familia: 'azul' },
  { hex: '#5a9be0', peso: 9, familia: 'azul' },
  { hex: '#2a9fb0', peso: 15, familia: 'turquesa' },
  { hex: '#0d6f78', peso: 13, familia: 'petroleo' },
  { hex: '#8fd6e0', peso: 8, familia: 'celeste' },
  { hex: '#8fd0e6', peso: 6, familia: 'celeste' },
  { hex: '#eef2f2', peso: 8, familia: 'tinta' },
]
const ANCHO_MAXIMO_TINTA = 36
const CALIDOS = ['#f3a53c', '#e0623a']
/** Proporción de piezas en ámbar y terracota: son acentos. */
const PROPORCION_CALIDA = 0.045

/** Distancia mínima entre los contornos de dos piezas, contando la vuelta de la baldosa. */
function sonVecinas(a: Pieza, b: Pieza): boolean {
  const alSegmento = (p: Punto, u: Punto, v: Punto) => {
    const dx = v[0] - u[0]
    const dy = v[1] - u[1]
    const t = Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p[0] - u[0] - t * dx, p[1] - u[1] - t * dy)
  }
  return [-ANCHO, 0, ANCHO].some((corrimiento) => {
    const otra = b.map(([x, y]): Punto => [x + corrimiento, y])
    const toca = (p: Pieza, q: Pieza) =>
      p.some((v) => q.some((u, i) => alSegmento(v, u, q[(i + 1) % q.length]) < JUNTA * 1.8))
    return toca(a, otra) || toca(otra, a)
  })
}

const centroX = (p: Pieza) => p.reduce((s, [x]) => s + x, 0) / p.length
const orden = piezas.map((_, i) => i).sort((a, b) => centroX(piezas[a]) - centroX(piezas[b]))
const vecinas = piezas.map((a, i) => piezas.flatMap((b, j) => (i !== j && sonVecinas(a, b) ? [j] : [])))

const colores: (Vidrio | undefined)[] = piezas.map(() => undefined)

// Los acentos cálidos se reparten a intervalos parejos, alternando ámbar y terracota.
const calidas = Math.floor(piezas.length * PROPORCION_CALIDA)
for (let i = 0; i < calidas; i++) {
  let j = Math.floor(((i + entre(0.25, 0.75)) * orden.length) / calidas)
  while (vecinas[orden[j]].some((v) => colores[v]?.familia === 'calido')) j = (j + 1) % orden.length
  colores[orden[j]] = { hex: CALIDOS[i % 2], peso: 0, familia: 'calido' }
}

// Cada pieza toma el azul más atrasado respecto de su peso entre los que no tocan a un igual.
const usados = new Map<string, number>(AZULES.map((v) => [v.hex, 0]))
for (const i of orden) {
  if (colores[i]) continue
  const ocupadas = new Set(vecinas[i].map((v) => colores[v]?.familia))
  // La tinta es el tono más luminoso: va en piezas chicas, para que no encandile.
  const xs = piezas[i].map(([x]) => x)
  const chica = Math.max(...xs) - Math.min(...xs) < ANCHO_MAXIMO_TINTA
  const libres = AZULES.filter((v) => !ocupadas.has(v.familia) && (chica || v.familia !== 'tinta'))
  const candidatos = libres.length ? libres : AZULES
  const puntaje = new Map(candidatos.map((v) => [v.hex, (usados.get(v.hex)! + entre(0, 2.2)) / v.peso]))
  const elegido = candidatos.reduce((a, b) => (puntaje.get(b.hex)! < puntaje.get(a.hex)! ? b : a))
  colores[i] = elegido
  usados.set(elegido.hex, usados.get(elegido.hex)! + 1)
}

/** Aclara u oscurece un color sumando `delta` puntos de luminosidad (HSL). */
function conLuz(hex: string, delta: number): string {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(...rgb)
  const min = Math.min(...rgb)
  const l = (max + min) / 2
  const nueva = Math.max(0, Math.min(1, l + delta / 100))
  // Con tono y saturación fijos, cada canal se aparta de la luminosidad en proporción al croma.
  const escala = (1 - Math.abs(2 * nueva - 1)) / (1 - Math.abs(2 * l - 1) || 1)
  return `#${rgb
    .map((c) =>
      Math.round(Math.max(0, Math.min(1, nueva + (c - l) * escala)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/* Salida */

const numero = (n: number) => String(Math.round(n * 10) / 10)

const trazos = new Map<string, string[]>()
piezas.forEach((p, i) => {
  // Tres luminosidades por color: la pieza brilla como vidrio o cerámica y el archivo agrupa por relleno.
  // La tinta sólo se oscurece: aclarada se vuelve un blanco puro.
  const { hex, familia } = colores[i]!
  const tono = Math.floor(azar() * 3) * 4 - 4
  const relleno = conLuz(hex, familia === 'tinta' ? Math.min(tono, 0) : tono)
  const xs = p.map(([x]) => x)
  // Una pieza que cruza un borde de la baldosa se dibuja también en el borde opuesto.
  const copias = [0, ...(Math.max(...xs) > ANCHO ? [-ANCHO] : []), ...(Math.min(...xs) < 0 ? [ANCHO] : [])]
  for (const dx of copias) {
    const d = `M${p.map(([x, y]) => `${numero(x + dx)} ${numero(y)}`).join(' ')}Z`
    trazos.set(relleno, [...(trazos.get(relleno) ?? []), d])
  }
})

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">
${[...trazos].map(([relleno, ds]) => `<path fill="${relleno}" d="${ds.join('')}"/>`).join('\n')}
</svg>
`
await writeFile(SALIDA, svg)

const cuenta = new Map<string, number>()
colores.forEach((c) => cuenta.set(c!.hex, (cuenta.get(c!.hex) ?? 0) + 1))
console.log(`guarda.svg: ${(svg.length / 1024).toFixed(1)} KB, ${piezas.length} piezas`)
console.log(Object.fromEntries(cuenta))
const repetidas = vecinas.reduce((n, vs, i) => n + vs.filter((j) => j > i && colores[i] === colores[j]).length, 0)
console.log(`vecinas del mismo color: ${repetidas}`)
