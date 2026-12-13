import { describe, expect, it } from 'vitest'
import { crearHash, verificarClave } from '@/sesion/clave'
import { claveAleatoria } from './ayuda'

describe('clave', () => {
  it('acepta la clave correcta y rechaza otra', async () => {
    const clave = claveAleatoria()
    const hash = await crearHash(clave)
    expect(await verificarClave(clave, hash)).toBe(true)
    expect(await verificarClave(`${clave}x`, hash)).toBe(false)
    expect(await verificarClave('', hash)).toBe(false)
  })

  it('dos hashes de la misma clave difieren', async () => {
    const clave = claveAleatoria()
    expect(await crearHash(clave)).not.toBe(await crearHash(clave))
  })

  it('el hash no contiene "$" ni la clave, y declara el costo de scrypt', async () => {
    const clave = claveAleatoria()
    const hash = await crearHash(clave)
    expect(hash).not.toContain('$')
    expect(hash).not.toContain(clave)
    expect(hash.split(':').slice(0, 4)).toEqual(['scrypt', '32768', '8', '1'])
  })

  it('un hash mal formado no verifica nada y no lanza', async () => {
    const clave = claveAleatoria()
    const bueno = await crearHash(clave)
    const [, n, r, p, sal] = bueno.split(':')
    const malos = [
      '',
      'cualquier cosa',
      'scrypt:1:2:3',
      `scrypt:${n}:${r}:${p}:${sal}`,
      `scrypt:${n}:${r}:${p}:${sal}:`,
      `scrypt:abc:${r}:${p}:${sal}:AAAA`,
      `scrypt:3:${r}:${p}:${sal}:AAAA`,
      `scrypt:99999999999:${r}:${p}:${sal}:AAAA`,
      `otro:${n}:${r}:${p}:${sal}:AAAA`,
    ]
    for (const hash of malos) expect(await verificarClave(clave, hash)).toBe(false)
  })
})
