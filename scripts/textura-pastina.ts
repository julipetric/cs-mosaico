// Genera `public/sitio/pastina.webp`: el grano de la pastina clara que llena las juntas de un
// mosaico. Es un ruido con relieve iluminado de costado, en el tono de `--pastina`, que se repite
// sin costuras en los dos sentidos.
//   node --import tsx scripts/textura-pastina.ts
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const LADO = 640
/** `--pastina` (`globals.css`): el promedio de la textura coincide con el color plano. */
const PASTINA = [0xf6, 0xfa, 0xfa] as const
/** Desvío estándar de la textura, en niveles de 0 a 255: el relieve se nota sin competir con el texto. */
const CONTRASTE = 1.7
/** Celdas de ruido por lado: iguales en los dos sentidos, porque la pastina no tiene veta. */
const CELDAS = { x: 9, y: 9 }
const OCTAVAS = 6

const SALIDA = fileURLToPath(new URL('../public/sitio/pastina.webp', import.meta.url))

/** Valor fijo entre 0 y 1 para cada nudo de la grilla de ruido. */
function nudo(x: number, y: number, octava: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(octava + 1, 974634777)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const suave = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** Ruido periódico: los nudos dan la vuelta al llegar al borde, y por eso la textura cierra. */
function altura(px: number, py: number): number {
  let total = 0
  let amplitud = 1
  for (let o = 0; o < OCTAVAS; o++) {
    const cx = CELDAS.x * 2 ** o
    const cy = CELDAS.y * 2 ** o
    const x = (px / LADO) * cx
    const y = (py / LADO) * cy
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const tx = suave(x - x0)
    const ty = suave(y - y0)
    const v = (dx: number, dy: number) => nudo((x0 + dx) % cx, (y0 + dy) % cy, o)
    const arriba = v(0, 0) + (v(1, 0) - v(0, 0)) * tx
    const abajo = v(0, 1) + (v(1, 1) - v(0, 1)) * tx
    total += (arriba + (abajo - arriba) * ty) * amplitud
    amplitud *= 0.52
  }
  return total
}

const alturas = new Float64Array(LADO * LADO)
for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) alturas[y * LADO + x] = altura(x, y)

// Luz rasante desde arriba a la izquierda: cada punto brilla según cuánto sube hacia esa esquina.
const luz = new Float64Array(LADO * LADO)
for (let y = 0; y < LADO; y++) {
  for (let x = 0; x < LADO; x++) {
    const aca = alturas[y * LADO + x]
    const izquierda = alturas[y * LADO + ((x + LADO - 1) % LADO)]
    const arriba = alturas[((y + LADO - 1) % LADO) * LADO + x]
    luz[y * LADO + x] = (aca - izquierda) * 0.7 + (aca - arriba)
  }
}
const desvio = Math.sqrt(luz.reduce((suma, v) => suma + v * v, 0) / luz.length)

const pixeles = Buffer.alloc(LADO * LADO * 3)
luz.forEach((v, i) => {
  // Las sombras profundas se acotan: una grieta muy negra se notaría en cada repetición.
  const relieve = Math.max(-2.6, Math.min(2.2, v / desvio)) * CONTRASTE
  PASTINA.forEach((canal, c) => {
    pixeles[i * 3 + c] = Math.max(0, Math.min(255, Math.round(canal + relieve)))
  })
})
const salida = await sharp(pixeles, { raw: { width: LADO, height: LADO, channels: 3 } })
  .webp({ quality: 70 })
  .toBuffer()
await writeFile(SALIDA, salida)
console.log(`pastina.webp: ${(salida.length / 1024).toFixed(1)} KB`)
