// Genera `fotos-originales/planilla.html`: una página sola, sin dependencias, para revisar en
// una computadora las obras de `datos/obras.json` y las fotos descartadas. Las fotos van
// embebidas como WebP chico, así que el archivo se puede enviar por sí mismo.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { validarFichas, type Ficha } from '../src/carga/cargar.ts'
import { etiquetaEstado, textoPrecio } from '../src/dominio/obra.ts'

const RAIZ = fileURLToPath(new URL('../fotos-originales/', import.meta.url))
const CARPETA_FOTOS = join(RAIZ, 'drive')
const RUTA_SALIDA = join(RAIZ, 'planilla.html')
const RUTA_FICHAS = fileURLToPath(new URL('../datos/obras.json', import.meta.url))
const ANCHO_VISTA = 500
/**
 * Fotos que se listan sólo por nombre y no se embeben: aparece una persona, según
 * `descartadas.json`.
 */
const SIN_VISTA_PREVIA = new Set(['20210101_125217.jpg'])

interface Descartada {
  archivo: string
  motivo: string
}

/** Escapa el texto para usarlo en contenido HTML o en atributos entre comillas dobles. */
export function escapar(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Precio tal como lo ve quien revisa la planilla. Usa la regla del dominio y sólo agrega el
 * texto de las obras vendidas, que el dominio deja sin precio.
 */
export function precioParaPlanilla(ficha: Pick<Ficha, 'estado' | 'precio'>): string {
  const estado = ficha.estado ?? 'por_encargo'
  return textoPrecio({ estado, precio: ficha.precio }) ?? 'No se muestra (vendida)'
}

/** Versión chica de la foto, con la orientación EXIF aplicada, como data URI. */
async function vistaPrevia(archivo: string): Promise<string> {
  // Las advertencias del decodificador no bloquean la vista previa; sólo los errores, que
  // incluyen los archivos truncados.
  const datos = await sharp(join(CARPETA_FOTOS, archivo), { failOn: 'error' })
    .rotate()
    .resize({ width: ANCHO_VISTA, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer()
  return `data:image/webp;base64,${datos.toString('base64')}`
}

function fotoHtml(archivo: string, alt: string, src: string | null): string {
  const imagen =
    src === null
      ? `<p class="sin-vista">Sin vista previa</p>`
      : `<img src="${src}" alt="${escapar(alt)}" loading="lazy">`
  return `<figure>${imagen}<figcaption>${escapar(archivo)}</figcaption></figure>`
}

async function obraHtml(ficha: Ficha): Promise<string> {
  const fotos: string[] = []
  for (const archivo of ficha.fotos) {
    const src = SIN_VISTA_PREVIA.has(archivo) ? null : await vistaPrevia(archivo)
    fotos.push(fotoHtml(archivo, ficha.titulo, src))
  }
  const estado = etiquetaEstado({ estado: ficha.estado ?? 'por_encargo', stock: null })
  const marca = ficha.destacada ? `<p class="destacada">Destacada</p>` : ''
  return `<article class="obra">
  <div class="fotos">${fotos.join('')}</div>
  <div class="texto">
    <h3>${escapar(ficha.titulo)}</h3>
    ${marca}
    <dl>
      <dt>Medidas</dt><dd>${escapar(ficha.medidas ?? 'Sin medidas')}</dd>
      <dt>Precio</dt><dd>${escapar(precioParaPlanilla(ficha))}</dd>
      <dt>Estado</dt><dd>${escapar(estado)}</dd>
      <dt>Descripción</dt><dd>${escapar(ficha.descripcion ?? 'Sin descripción')}</dd>
      <dt>Enlace</dt><dd>${escapar(ficha.slug)}</dd>
    </dl>
  </div>
</article>`
}

function descartadasHtml(descartadas: Descartada[]): string {
  const items = descartadas
    .map((d) => `<li><code>${escapar(d.archivo)}</code>: ${escapar(d.motivo)}</li>`)
    .join('\n')
  return `<section class="descartadas">
<h2>Fotos descartadas (${descartadas.length})</h2>
<ul>
${items}
</ul>
</section>`
}

// Tarjetas de unos 300 px en computadora (varias por fila, con la foto arriba y los datos
// debajo). En pantallas angostas, `minmax` las deja de a una.
const ESTILO = `
  body { margin: 0; padding: 24px; background: #f7f7f5; color: #1f2326;
    font-family: system-ui, "Segoe UI", Arial, sans-serif; font-size: 16px; line-height: 1.5; }
  h1 { font-size: 28px; margin: 0 0 8px; }
  h2 { font-size: 22px; margin: 36px 0 16px; border-bottom: 2px solid #c9ccce; padding-bottom: 4px; }
  h3 { font-size: 18px; margin: 0 0 4px; }
  .resumen { margin: 0 0 16px; }
  .obras { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
    min-width: 0;
    gap: 16px; align-items: start; }
  .obra { display: flex; flex-direction: column; min-width: 0; background: #fff; border: 1px solid #d9dcde;
    border-radius: 6px; overflow: hidden; }
  .fotos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; background: #ececea; }
  .fotos:has(figure:nth-child(2)) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  figure { margin: 0; }
  figure img { width: 100%; height: auto; display: block; }
  figcaption { font-size: 12px; color: #555; padding: 4px 8px; word-break: break-all; }
  .sin-vista { font-size: 13px; color: #555; margin: 0; padding: 40px 8px; text-align: center; }
  .texto { padding: 12px 16px 16px; }
  .destacada { display: inline-block; font-weight: bold; background: #fde7b8;
    padding: 2px 8px; border-radius: 4px; margin: 0 0 8px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 12px; margin: 8px 0 0; }
  dt { font-weight: bold; }
  dd { margin: 0; overflow-wrap: anywhere; }
  .descartadas { font-size: 13px; }
  .descartadas ul { padding-left: 20px; }
`

async function main(): Promise<void> {
  const fichas = validarFichas(JSON.parse(await readFile(RUTA_FICHAS, 'utf8')))
  const descartadas: Descartada[] = JSON.parse(
    await readFile(join(RAIZ, 'descartadas.json'), 'utf8'),
  )

  const porCategoria = new Map<string, Ficha[]>()
  for (const ficha of fichas) {
    const lista = porCategoria.get(ficha.categoria) ?? []
    lista.push(ficha)
    porCategoria.set(ficha.categoria, lista)
  }

  const secciones: string[] = []
  for (const [categoria, lista] of porCategoria) {
    const obras: string[] = []
    for (const ficha of lista) obras.push(await obraHtml(ficha))
    secciones.push(
      `<section class="categoria">
<h2>${escapar(categoria)} (${lista.length})</h2>
<div class="obras">
${obras.join('\n')}
</div>
</section>`,
    )
  }

  const conteos = [...porCategoria].map(([c, l]) => `${escapar(c)}: ${l.length}`).join(' · ')
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Planilla de obras</title>
<style>${ESTILO}</style>
</head>
<body>
<h1>Planilla de obras</h1>
<p class="resumen">${fichas.length} obras en ${porCategoria.size} categorías. ${conteos}.</p>
${secciones.join('\n')}
${descartadasHtml(descartadas)}
</body>
</html>
`
  await writeFile(RUTA_SALIDA, html, 'utf8')
  console.log(`Planilla escrita en ${RUTA_SALIDA} (${Buffer.byteLength(html)} bytes).`)
}

// Importar el módulo (por ejemplo, desde las pruebas) no debe escribir la planilla.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
