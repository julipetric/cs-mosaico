// Genera las tres fotos fijas del sitio en `public/sitio/` a partir de los originales locales
// de `fotos-originales/drive/`. Salen derechas, sin metadatos, en WebP de 960 y 1800 px de ancho.
//   node --import tsx scripts/fotos-sitio.ts
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ORIGINALES = fileURLToPath(new URL('../fotos-originales/drive/', import.meta.url))
const SALIDA = fileURLToPath(new URL('../public/sitio/', import.meta.url))
const ANCHOS = [960, 1800] as const
const CALIDAD_WEBP = 80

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

async function generar({ nombre, original, recorte }: FotoDelSitio): Promise<void> {
  const entrada = await readFile(join(ORIGINALES, original))
  // `rotate()` aplica la orientación EXIF; el recorte se expresa sobre la imagen ya derecha.
  const derecha = await sharp(entrada, { failOn: 'error' }).rotate().toBuffer()
  for (const ancho of ANCHOS) {
    let imagen = sharp(derecha, { failOn: 'error' })
    if (recorte) imagen = imagen.extract(recorte)
    const salida = await imagen
      .resize({ width: ancho, withoutEnlargement: true })
      .webp({ quality: CALIDAD_WEBP })
      .toBuffer()
    await writeFile(join(SALIDA, `${nombre}-${ancho}.webp`), salida)
  }
}

await mkdir(SALIDA, { recursive: true })
for (const foto of FOTOS) await generar(foto)
