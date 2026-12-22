// Genera las tres fotos fijas del sitio en `public/sitio/`. Cada foto sale en AVIF y en WebP, en
// anchos de 640, 960, 1280 y 1800 px. Las salidas van derechas y sin metadatos.
// `paloma-960.webp` lo lee `scripts/imagen-compartir.ts`, por eso ese nombre se conserva.
//   node --import tsx scripts/fotos-sitio.ts [carpeta-de-originales]
// El argumento es opcional. Sin él, los originales se leen de `fotos-originales/drive/` dentro del
// repositorio; con él, se usa la carpeta indicada, que puede estar fuera del repositorio.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp, { type Sharp } from 'sharp'

const ORIGINALES_POR_DEFECTO = fileURLToPath(new URL('../fotos-originales/drive/', import.meta.url))
const ORIGINALES = process.argv[2] ? resolve(process.argv[2]) : ORIGINALES_POR_DEFECTO
const SALIDA = fileURLToPath(new URL('../public/sitio/', import.meta.url))
const ANCHOS = [640, 960, 1280, 1800] as const
const CALIDAD_AVIF = 52
const ESFUERZO_AVIF = 6
const CALIDAD_WEBP = 76

// AVIF antes que WebP: el navegador toma el primer `<source>` que soporta, y WebP queda como respaldo
// en el `<img>`.
const FORMATOS = [
  {
    extension: 'avif',
    codificar: (imagen: Sharp) =>
      imagen.avif({ quality: CALIDAD_AVIF, effort: ESFUERZO_AVIF }).toBuffer(),
  },
  {
    extension: 'webp',
    codificar: (imagen: Sharp) => imagen.webp({ quality: CALIDAD_WEBP }).toBuffer(),
  },
] as const

interface Recorte {
  left: number
  top: number
  width: number
  height: number
}

interface FotoDelSitio {
  nombre: string
  original: string
  /** Región a conservar, en píxeles de la foto ya enderezada. Sin recorte, se usa entera. */
  recorte?: Recorte
}

const FOTOS: FotoDelSitio[] = [
  // El mosaico circular ocupa un círculo de unos 1890 px de diámetro centrado en (1033, 1060);
  // el recorte cuadrado queda unos 20 px dentro del borde para que, al mostrarse como círculo,
  // no asome la pared.
  {
    nombre: 'paloma',
    original: '20250412_181738.jpg',
    recorte: { left: 108, top: 135, width: 1850, height: 1850 },
  },
  { nombre: 'ceci', original: '20240420_121131.jpg' },
  // El recorte deja afuera la franja inferior, donde el nombre del lugar llega hasta el borde de
  // la foto, y conserva la pieza: la Virgen, el Niño y las flores.
  {
    nombre: 'encargos',
    original: '20260517_201449.jpg',
    recorte: { left: 0, top: 0, width: 3926, height: 2420 },
  },
]

/** Devuelve una línea de informe por archivo escrito. */
async function generar({ nombre, original, recorte }: FotoDelSitio): Promise<string[]> {
  const entrada = await readFile(join(ORIGINALES, original))
  // `rotate()` aplica la orientación EXIF; el recorte se expresa sobre la imagen ya derecha.
  const derecha = await sharp(entrada, { failOn: 'error' }).rotate().toBuffer()
  const informe: string[] = []
  for (const ancho of ANCHOS) {
    for (const { extension, codificar } of FORMATOS) {
      let imagen = sharp(derecha, { failOn: 'error' })
      if (recorte) imagen = imagen.extract(recorte)
      const salida = await codificar(
        imagen.resize({ width: ancho, withoutEnlargement: true }),
      )
      const archivo = `${nombre}-${ancho}.${extension}`
      await writeFile(join(SALIDA, archivo), salida)
      informe.push(
        `${archivo.padEnd(20)} ${extension.padEnd(5)} ${String(ancho).padStart(5)} px ${(salida.length / 1024).toFixed(1).padStart(8)} KB`,
      )
    }
  }
  return informe
}

await mkdir(SALIDA, { recursive: true })
const informes = await Promise.all(FOTOS.map(generar))
for (const linea of informes.flat()) console.log(linea)
