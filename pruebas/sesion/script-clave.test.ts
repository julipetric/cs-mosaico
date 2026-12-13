import { describe, expect, it } from 'vitest'
import { ARGUMENTOS_VERCEL, actualizarEnvLocal, interpretarTeclas, validarClave } from '../../scripts/clave'

const SECRETO = 'f'.repeat(64)
const generar = () => 'g'.repeat(64)

describe('validarClave', () => {
  it('exige 10 caracteres o más', () => {
    expect(validarClave('123456789', '123456789')).toMatch(/10 caracteres/)
    expect(validarClave('1234567890', '1234567890')).toBeNull()
  })

  it('exige que las dos coincidan', () => {
    expect(validarClave('1234567890', '1234567891')).toMatch(/no coinciden/)
  })
})

describe('actualizarEnvLocal', () => {
  it('en un archivo vacío agrega CLAVE_HASH y un SECRETO_SESION generado', () => {
    expect(actualizarEnvLocal('', 'h1', generar)).toBe(`CLAVE_HASH=h1\nSECRETO_SESION=${generar()}\n`)
  })

  it('conserva las demás líneas y reemplaza CLAVE_HASH donde estaba', () => {
    const previo = `# local\nDATABASE_URL=postgres://x\nCLAVE_HASH=viejo\nSECRETO_SESION=${SECRETO}\nOTRA=1\n`
    expect(actualizarEnvLocal(previo, 'nuevo', generar)).toBe(
      `# local\nDATABASE_URL=postgres://x\nCLAVE_HASH=nuevo\nSECRETO_SESION=${SECRETO}\nOTRA=1\n`,
    )
  })

  it('no cambia un SECRETO_SESION vigente', () => {
    expect(actualizarEnvLocal(`SECRETO_SESION=${SECRETO}`, 'h', generar)).toContain(
      `SECRETO_SESION=${SECRETO}\n`,
    )
  })

  it('reemplaza un SECRETO_SESION vacío o corto, sin duplicarlo', () => {
    for (const linea of ['SECRETO_SESION=', 'SECRETO_SESION=corto']) {
      const salida = actualizarEnvLocal(`A=1\n${linea}\n`, 'h', generar)
      expect(salida.match(/SECRETO_SESION=/g)).toHaveLength(1)
      expect(salida).toContain(`SECRETO_SESION=${generar()}`)
      expect(salida).toContain('A=1')
    }
  })

  it('agrega CLAVE_HASH al final si no estaba y respeta el fin de línea CRLF', () => {
    const salida = actualizarEnvLocal(`A=1\r\nSECRETO_SESION=${SECRETO}\r\n`, 'h', generar)
    expect(salida).toBe(`A=1\r\nSECRETO_SESION=${SECRETO}\r\nCLAVE_HASH=h\r\n`)
  })

  it('un archivo sin salto final no pierde su última línea', () => {
    expect(actualizarEnvLocal('A=1', 'h', generar).startsWith('A=1\nCLAVE_HASH=h')).toBe(true)
  })
})

describe('ARGUMENTOS_VERCEL', () => {
  it('son los documentados por la CLI y no llevan la clave ni el hash', () => {
    expect(ARGUMENTOS_VERCEL).toEqual([
      'env', 'add', 'CLAVE_HASH', '--environment', 'production', '--force', '--sensitive', '--yes',
    ])
    expect(ARGUMENTOS_VERCEL.every((a) => !a.includes(':') && !a.includes('$'))).toBe(true)
  })
})

describe('interpretarTeclas', () => {
  const ESC = '\u001b'
  const limpio = (trozo: string) => interpretarTeclas('', trozo)

  it('descarta flechas y teclas de función y conserva el texto', () => {
    expect(limpio(`ab${ESC}[Acd${ESC}[3~e${ESC}OPf${ESC}[1;5Cg`)).toEqual({
      teclas: 'abcdefg',
      pendiente: '',
    })
  })

  it('Esc seguida de Enter en el mismo trozo conserva el Enter', () => {
    expect(limpio(`ab${ESC}\r`)).toEqual({ teclas: 'ab\r', pendiente: '' })
    expect(limpio(`${ESC}\n`)).toEqual({ teclas: '\n', pendiente: '' })
  })

  it('una Esc al final queda pendiente y se descarta cuando llega otra tecla', () => {
    const primero = limpio(`ab${ESC}`)
    expect(primero).toEqual({ teclas: 'ab', pendiente: ESC })
    expect(interpretarTeclas(primero.pendiente, '\r')).toEqual({ teclas: '\r', pendiente: '' })
  })

  it('una secuencia partida entre trozos no deja caracteres en la clave', () => {
    let estado = limpio(`ab${ESC}`)
    expect(estado.teclas).toBe('ab')
    estado = interpretarTeclas(estado.pendiente, '[')
    expect(estado).toEqual({ teclas: '', pendiente: `${ESC}[` })
    estado = interpretarTeclas(estado.pendiente, '1;5')
    expect(estado).toEqual({ teclas: '', pendiente: `${ESC}[1;5` })
    expect(interpretarTeclas(estado.pendiente, 'Cxy')).toEqual({ teclas: 'xy', pendiente: '' })
  })

  it('una secuencia SS3 partida tampoco deja restos', () => {
    const estado = interpretarTeclas('', `${ESC}O`)
    expect(estado).toEqual({ teclas: '', pendiente: `${ESC}O` })
    expect(interpretarTeclas(estado.pendiente, 'Pz')).toEqual({ teclas: 'z', pendiente: '' })
  })

  it('un trozo sin escapes pasa igual', () => {
    expect(limpio('clave-1234')).toEqual({ teclas: 'clave-1234', pendiente: '' })
  })
})
