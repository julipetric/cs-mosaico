import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearAlmacenLocal, obtenerAlmacen } from '@/fotos/almacen'

let raiz: string

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'almacen-'))
})

afterEach(async () => {
  vi.unstubAllEnvs()
  await rm(raiz, { recursive: true, force: true })
})

describe('almacén local', () => {
  it('guarda, devuelve /_local/… y borra', async () => {
    const almacen = crearAlmacenLocal(raiz)
    const url = await almacen.guardar('obras/abc/480.webp', Buffer.from('datos'))

    expect(url).toBe('/_local/obras/abc/480.webp')
    expect(await readFile(join(raiz, 'obras/abc/480.webp'), 'utf8')).toBe('datos')

    await almacen.borrar([url])
    expect(existsSync(join(raiz, 'obras/abc/480.webp'))).toBe(false)
  })

  it('borrar ignora los archivos que ya no existen', async () => {
    const almacen = crearAlmacenLocal(raiz)

    await expect(almacen.borrar(['/_local/obras/nadie/480.webp'])).resolves.toBeUndefined()
  })

  it('no borra fuera de su carpeta', async () => {
    const almacen = crearAlmacenLocal(join(raiz, 'local'))
    const nombre = 'ajeno.txt'
    await writeFile(join(raiz, nombre), 'intacto')

    await expect(almacen.borrar([`/_local/../${nombre}`])).rejects.toThrow()
    expect(await readFile(join(raiz, nombre), 'utf8')).toBe('intacto')
  })
})

describe('obtenerAlmacen', () => {
  it('sin token ni Vercel no exige configuración', () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '')
    vi.stubEnv('VERCEL', '')

    expect(() => obtenerAlmacen()).not.toThrow()
  })

  it('en Vercel sin token falla y nombra la variable', () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '')
    vi.stubEnv('VERCEL', '1')

    expect(() => obtenerAlmacen()).toThrow(/BLOB_READ_WRITE_TOKEN/)
  })
})
