// Carga la clave del panel: pide la clave dos veces sin mostrarla, calcula su hash y lo
// guarda en CLAVE_HASH, en Vercel (producción) o en `.env.local` con `--local`.
// Sólo el hash sale de este proceso; la clave nunca se imprime ni se guarda.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { crearHash } from '../src/sesion/clave.ts'

const LARGO_MINIMO_CLAVE = 10
const LARGO_MINIMO_SECRETO = 32
const ARCHIVO_LOCAL = '.env.local'
const PROYECTO_VERCEL = join('.vercel', 'project.json')

/** Argumentos de `vercel env add`: el valor viaja por la entrada estándar, nunca aquí. */
export const ARGUMENTOS_VERCEL = [
  'env',
  'add',
  'CLAVE_HASH',
  '--environment',
  'production',
  '--force',
  '--sensitive',
  '--yes',
]

const ESC = '\u001b'

/**
 * Separa las teclas de texto de las secuencias de escape (flechas, teclas de función) que
 * llegan por la entrada estándar. `pendiente` es lo que quedó sin resolver al final del
 * trozo anterior: una Esc sola o una secuencia incompleta, que el trozo siguiente completa.
 * Una Esc que no abre una secuencia se descarta y la tecla que le sigue se conserva.
 * Devuelve las teclas útiles y lo que queda pendiente para el próximo trozo.
 */
export function interpretarTeclas(
  pendiente: string,
  trozo: string,
): { teclas: string; pendiente: string } {
  const texto = pendiente + trozo
  let teclas = ''
  let i = 0
  while (i < texto.length) {
    if (texto[i] !== ESC) {
      teclas += texto[i++]
      continue
    }
    if (i + 1 === texto.length) return { teclas, pendiente: ESC }
    const tipo = texto[i + 1]
    if (tipo === 'O') {
      if (i + 2 === texto.length) return { teclas, pendiente: texto.slice(i) }
      i += 3
    } else if (tipo === '[') {
      let j = i + 2
      while (j < texto.length && /[0-?]/.test(texto[j])) j++
      while (j < texto.length && /[ -/]/.test(texto[j])) j++
      if (j === texto.length) return { teclas, pendiente: texto.slice(i) }
      i = j + 1
    } else {
      i++
    }
  }
  return { teclas, pendiente: '' }
}

/** Mensaje de error si la clave no sirve, o `null` si es válida. */
export function validarClave(clave: string, repeticion: string): string | null {
  if (clave.length < LARGO_MINIMO_CLAVE) {
    return `La clave debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`
  }
  if (clave !== repeticion) return 'Las dos claves no coinciden.'
  return null
}

function nombreDeLinea(linea: string): string | null {
  return /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(linea)?.[1] ?? null
}

function valorDeLinea(linea: string): string {
  return linea.slice(linea.indexOf('=') + 1).trim()
}

/**
 * Texto de `.env.local` con CLAVE_HASH fijada y SECRETO_SESION presente. Conserva las demás
 * líneas, reemplaza la de CLAVE_HASH donde estaba y sólo genera un secreto nuevo si falta
 * o está vacío o es más corto que lo que exige la sesión.
 */
export function actualizarEnvLocal(
  texto: string,
  hash: string,
  generarSecreto: () => string = () => randomBytes(32).toString('hex'),
): string {
  const fin = texto.includes('\r\n') ? '\r\n' : '\n'
  const lineas = texto === '' ? [] : texto.split(/\r?\n/)
  if (lineas.at(-1) === '') lineas.pop()

  let hayHash = false
  const resultado = lineas.map((linea) => {
    if (nombreDeLinea(linea) !== 'CLAVE_HASH') return linea
    hayHash = true
    return `CLAVE_HASH=${hash}`
  })
  if (!hayHash) resultado.push(`CLAVE_HASH=${hash}`)

  const secretoVigente = lineas.some(
    (l) =>
      nombreDeLinea(l) === 'SECRETO_SESION' &&
      valorDeLinea(l).replace(/^["']|["']$/g, '').length >= LARGO_MINIMO_SECRETO,
  )
  if (!secretoVigente) {
    const sinSecreto = resultado.filter((l) => nombreDeLinea(l) !== 'SECRETO_SESION')
    sinSecreto.push(`SECRETO_SESION=${generarSecreto()}`)
    return sinSecreto.join(fin) + fin
  }
  return resultado.join(fin) + fin
}

/** Lee una línea sin mostrar lo que se escribe. Ctrl+C termina el proceso. */
function leerSinEco(pregunta: string): Promise<string> {
  return new Promise((resolver) => {
    const entrada = process.stdin
    process.stdout.write(pregunta)
    entrada.setRawMode(true)
    entrada.resume()
    entrada.setEncoding('utf8')
    let escrito = ''
    let pendiente = ''
    const alRecibir = (trozo: string) => {
      const interpretado = interpretarTeclas(pendiente, trozo)
      pendiente = interpretado.pendiente
      for (const caracter of interpretado.teclas) {
        if (caracter === '\u0003') {
          process.stdout.write('\n')
          process.exit(130)
        } else if (caracter === '\r' || caracter === '\n') {
          entrada.setRawMode(false)
          entrada.pause()
          entrada.off('data', alRecibir)
          process.stdout.write('\n')
          resolver(escrito)
          return
        } else if (caracter === '\u007f' || caracter === '\b') {
          escrito = escrito.slice(0, -1)
        } else {
          escrito += caracter
        }
      }
    }
    entrada.on('data', alRecibir)
  })
}

/**
 * Comando y argumentos para ejecutar la CLI de Vercel sin pasar por un intérprete de
 * comandos. En Windows `vercel` es un `.cmd` que lanza `vc.js` con node; se ejecuta ese
 * archivo directamente.
 */
function resolverVercel(): { comando: string; base: string[] } | null {
  if (process.platform !== 'win32') return { comando: 'vercel', base: [] }
  for (const carpeta of (process.env.PATH ?? '').split(delimiter)) {
    if (!carpeta || !existsSync(join(carpeta, 'vercel.cmd'))) continue
    const vc = join(carpeta, 'node_modules', 'vercel', 'dist', 'vc.js')
    if (existsSync(vc)) return { comando: process.execPath, base: [vc] }
  }
  return null
}

function cargarEnVercel(hash: string): Promise<number> {
  const cli = resolverVercel()
  if (!cli) {
    console.error('No encuentro la CLI de Vercel. Instalala con: npm i -g vercel')
    return Promise.resolve(1)
  }
  return new Promise((resolver) => {
    const hijo = spawn(cli.comando, [...cli.base, ...ARGUMENTOS_VERCEL], {
      stdio: ['pipe', 'inherit', 'inherit'],
      shell: false,
    })
    hijo.on('error', (error) => {
      console.error(`No pude ejecutar Vercel: ${error.message}`)
      resolver(1)
    })
    hijo.on('close', (codigo) => resolver(codigo ?? 1))
    hijo.stdin.on('error', () => {})
    hijo.stdin.end(hash)
  })
}

async function principal(): Promise<number> {
  const local = process.argv.includes('--local')
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Este comando pide la clave por teclado: ejecutalo en una terminal interactiva.')
    return 1
  }
  if (!local && !existsSync(PROYECTO_VERCEL)) {
    console.error(
      'Este proyecto no está vinculado a Vercel. Ejecutá `vercel link` y volvé a correr este comando,\n' +
        'o usá `npm run clave -- --local` para cargar la clave sólo en .env.local.',
    )
    return 1
  }

  const clave = await leerSinEco('Clave nueva: ')
  const repeticion = await leerSinEco('Repetí la clave: ')
  const error = validarClave(clave, repeticion)
  if (error) {
    console.error(error)
    return 1
  }
  const hash = await crearHash(clave)

  if (local) {
    const previo = existsSync(ARCHIVO_LOCAL) ? readFileSync(ARCHIVO_LOCAL, 'utf8') : ''
    writeFileSync(ARCHIVO_LOCAL, actualizarEnvLocal(previo, hash))
    console.log(`CLAVE_HASH guardada en ${ARCHIVO_LOCAL}. Reiniciá el servidor local para que la tome.`)
    return 0
  }

  const codigo = await cargarEnVercel(hash)
  if (codigo !== 0) {
    console.error('Vercel no aceptó la variable: la clave no cambió.')
    return codigo
  }
  console.log(
    'CLAVE_HASH cargada en producción. Falta un deploy nuevo para que se aplique, y al aplicarse\n' +
      'se cierran las sesiones abiertas: Ceci tendrá que ingresar de nuevo.',
  )
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await principal())
}
