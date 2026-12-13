import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const N = 2 ** 15
const R = 8
const P = 1
const LARGO_SAL = 16
const LARGO_LLAVE = 64
const PREFIJO = 'scrypt'

// Cotas de los parámetros leídos de un hash: una variable de entorno alterada no puede
// pedir un costo que agote la memoria del servidor.
const N_MINIMO = 2 ** 15
const N_MAXIMO = 2 ** 20
const R_MAXIMO = 32
const P_MAXIMO = 16

// El mismo carácter acentuado llega compuesto o descompuesto según el dispositivo; NFKC
// los unifica antes de derivar.
const normalizar = (clave: string) => clave.normalize('NFKC')

function derivar(clave: string, sal: Buffer, largo: number, opciones: ScryptOptions): Promise<Buffer> {
  return new Promise((resolver, rechazar) => {
    scrypt(normalizar(clave), sal, largo, opciones, (error, llave) => (error ? rechazar(error) : resolver(llave)))
  })
}

// scrypt necesita 128 * N * r bytes; el doble deja margen sobre el mínimo que exige Node.
const memoriaMaxima = (n: number, r: number) => 256 * n * r

/**
 * Hash de la clave con la forma `scrypt:N:r:p:sal:llave`, con sal y llave en base64url.
 * Lleva los parámetros de costo y no usa `$`, que los archivos de entorno expanden.
 */
export async function crearHash(clave: string): Promise<string> {
  const sal = randomBytes(LARGO_SAL)
  const llave = await derivar(clave, sal, LARGO_LLAVE, {
    N,
    r: R,
    p: P,
    maxmem: memoriaMaxima(N, R),
  })
  return [PREFIJO, N, R, P, sal.toString('base64url'), llave.toString('base64url')].join(':')
}

function entero(texto: string): number {
  return /^\d{1,10}$/.test(texto) ? Number(texto) : NaN
}

/** Compara en tiempo constante. Un hash mal formado nunca verifica. */
export async function verificarClave(clave: string, hash: string): Promise<boolean> {
  const partes = hash.split(':')
  if (partes.length !== 6 || partes[0] !== PREFIJO) return false
  const [n, r, p] = [entero(partes[1]), entero(partes[2]), entero(partes[3])]
  const potenciaDeDos = Number.isInteger(n) && (n & (n - 1)) === 0
  if (!potenciaDeDos || n < N_MINIMO || n > N_MAXIMO) return false
  if (!(r >= 1 && r <= R_MAXIMO) || !(p >= 1 && p <= P_MAXIMO)) return false
  const sal = Buffer.from(partes[4], 'base64url')
  const esperada = Buffer.from(partes[5], 'base64url')
  if (sal.length === 0 || esperada.length === 0) return false
  try {
    const obtenida = await derivar(clave, sal, esperada.length, { N: n, r, p, maxmem: memoriaMaxima(n, r) })
    return timingSafeEqual(obtenida, esperada)
  } catch {
    return false
  }
}
