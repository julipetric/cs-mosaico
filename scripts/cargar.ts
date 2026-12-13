// Carga las obras de `datos/obras.json` en la base y el almacén que indica el entorno. Sin
// variables usa PGlite en `.datos-locales/` y `public/_local/`. Con DATABASE_URL o con
// BLOB_READ_WRITE_TOKEN escribe en esos servicios, y para hacerlo exige `--confirmar`.
// Sin ese flag muestra el destino y las obras pendientes, y termina sin escribir.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import {
  cargarObras,
  slugsCargados,
  validarFichas,
  verificarDestino,
  verificarFotos,
} from '../src/carga/cargar.ts'
import { obtenerDb } from '../src/db/conexion.ts'
import { obtenerAlmacen } from '../src/fotos/almacen.ts'

const RUTA_FICHAS = fileURLToPath(new URL('../datos/obras.json', import.meta.url))
const CARPETA_FOTOS = fileURLToPath(new URL('../fotos-originales/drive', import.meta.url))

/** Sólo el host de la base: la URL completa lleva la contraseña. */
function destinoDeBase(url: string | undefined): string {
  return url ? new URL(url).hostname : 'local'
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL
  const tokenBlob = process.env.BLOB_READ_WRITE_TOKEN
  const esLocal = verificarDestino({ DATABASE_URL: url, BLOB_READ_WRITE_TOKEN: tokenBlob }) === 'local'
  const confirmar = process.argv.includes('--confirmar')

  const fichas = validarFichas(JSON.parse(await readFile(RUTA_FICHAS, 'utf8')))
  await verificarFotos(fichas, CARPETA_FOTOS)
  console.log(`Base de datos: ${destinoDeBase(url)}`)
  console.log(`Fotos: ${tokenBlob ? 'Vercel Blob' : 'local'}`)

  const db = await obtenerDb()
  const registradas = await slugsCargados(db)
  const pendientes = fichas.filter((f) => !registradas.has(f.slug))
  console.log(
    `Obras en el archivo: ${fichas.length}. Ya cargadas: ${fichas.length - pendientes.length}. Pendientes: ${pendientes.length}.`,
  )

  if (!esLocal && !confirmar) {
    for (const ficha of pendientes) console.log(`  - ${ficha.titulo} (${ficha.slug})`)
    console.log('El destino no es local: no se escribió nada. Para cargar, repetir con --confirmar.')
    return
  }

  const almacen = obtenerAlmacen()
  const { agregadas, omitidas } = await cargarObras(
    db,
    almacen,
    fichas,
    CARPETA_FOTOS,
    (ficha, n, total) => console.log(`[${n}/${total}] ${ficha.titulo} (${ficha.slug})`),
  )
  console.log(`Listo: ${agregadas.length} agregadas, ${omitidas.length} omitidas.`)
  if (!esLocal) {
    console.log(
      'Recordatorio: la carga no invalida la caché del sitio. Hay que volver a publicar (deploy) para que las obras aparezcan.',
    )
  }
}

try {
  await main()
  // Neon mantiene abierto su pool; sin salida explícita el proceso no termina.
  process.exit(0)
} catch (error) {
  // Un fallo que además no pudo deshacerse trae la causa original y la del deshacer.
  const causas = error instanceof AggregateError ? error.errors : [error]
  for (const causa of causas) console.error(causa instanceof Error ? causa.message : causa)
  process.exit(1)
}
