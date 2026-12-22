// Genera la imagen para compartir el sitio (`src/app/opengraph-image.jpg`, 1200 x 630): la paloma
// en círculo sobre el cielo del encabezado, junto al corazón del logo. Sale en JPEG, sin metadatos.
//   node --import tsx scripts/imagen-compartir.ts
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { TESELAS_CORAZON } from '../src/componentes/corazon-teselas.ts'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const ANCHO = 1200
const ALTO = 630
/** `--cielo` (`globals.css`). */
const CIELO = '#bfe7ed'
const DIAMETRO_PALOMA = 560
const ANCHO_CORAZON = 380
// Colores de las teselas del corazón, en el orden de `CLASES_CORAZON` (`Corazon.module.css`).
const COLORES_CORAZON = ['#ffffff', '#3f7fd1', '#2bb0bd', '#2a62c9', '#8fd0e6', '#5a9be0']

async function generar(): Promise<void> {
  const circulo = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${DIAMETRO_PALOMA}" height="${DIAMETRO_PALOMA}"><circle cx="${DIAMETRO_PALOMA / 2}" cy="${DIAMETRO_PALOMA / 2}" r="${DIAMETRO_PALOMA / 2}" fill="#fff"/></svg>`,
  )
  const paloma = await sharp(await readFile(`${RAIZ}public/sitio/paloma-960.webp`))
    .resize(DIAMETRO_PALOMA, DIAMETRO_PALOMA)
    .composite([{ input: circulo, blend: 'dest-in' }])
    .png()
    .toBuffer()
  const trazados = TESELAS_CORAZON.map(
    ([clase, d]) => `<path fill="${COLORES_CORAZON[clase]}" d="${d}"/>`,
  ).join('')
  const svgCorazon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="5 20 330 300">${trazados}</svg>`
  const corazon = await sharp(Buffer.from(svgCorazon), { density: 300 })
    .resize({ width: ANCHO_CORAZON })
    .png()
    .toBuffer()
  const { height: altoCorazon = 0 } = await sharp(corazon).metadata()

  const salida = await sharp({
    create: { width: ANCHO, height: ALTO, channels: 3, background: CIELO },
  })
    .composite([
      { input: corazon, left: 90, top: Math.round((ALTO - altoCorazon) / 2) },
      { input: paloma, left: ANCHO - DIAMETRO_PALOMA - 70, top: Math.round((ALTO - DIAMETRO_PALOMA) / 2) },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer()
  await writeFile(`${RAIZ}src/app/opengraph-image.jpg`, salida)
  console.log(`opengraph-image.jpg: ${(salida.length / 1024).toFixed(0)} KB`)
}

await generar()
