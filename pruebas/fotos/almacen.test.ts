import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { del, put } from '@vercel/blob'
import { crearAlmacenLocal, obtenerAlmacen } from '@/fotos/almacen'

vi.mock('@vercel/blob', () => ({
  put: vi.fn(async (ruta: string) => ({ url: `https://blob.example/${ruta}` })),
  del: vi.fn(async () => undefined),
}))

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

  it('guardar rechaza una ruta que sale de la carpeta', async () => {
    const almacen = crearAlmacenLocal(join(raiz, 'local'))

    await expect(almacen.guardar('../escapada.webp', Buffer.from('x'))).rejects.toThrow()
    expect(existsSync(join(raiz, 'escapada.webp'))).toBe(false)
  })

  it('borrar valida todas las URL antes de borrar ninguna', async () => {
    const almacen = crearAlmacenLocal(raiz)
    const url = await almacen.guardar('obras/z/480.webp', Buffer.from('a'))

    await expect(almacen.borrar([url, 'https://ajena.example/x.webp'])).rejects.toThrow()
    expect(existsSync(join(raiz, 'obras/z/480.webp'))).toBe(true)
  })

  it('no borra fuera de su carpeta', async () => {
    const almacen = crearAlmacenLocal(join(raiz, 'local'))
    const nombre = 'ajeno.txt'
    await writeFile(join(raiz, nombre), 'intacto')

    await expect(almacen.borrar([`/_local/../${nombre}`])).rejects.toThrow()
    expect(await readFile(join(raiz, nombre), 'utf8')).toBe('intacto')
  })
})

describe('almacén de Vercel Blob', () => {
  beforeEach(() => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'token-de-prueba')
    vi.mocked(put).mockClear()
    vi.mocked(del).mockClear()
  })

  it('guarda público, como WebP y con caché de un año', async () => {
    const url = await obtenerAlmacen().guardar('obras/x/480.webp', Buffer.from('a'))

    expect(url).toBe('https://blob.example/obras/x/480.webp')
    expect(put).toHaveBeenCalledWith('obras/x/480.webp', Buffer.from('a'), {
      access: 'public',
      contentType: 'image/webp',
      cacheControlMaxAge: 365 * 24 * 60 * 60,
      token: 'token-de-prueba',
    })
  })

  it('borrar con una lista vacía no llama a del', async () => {
    await obtenerAlmacen().borrar([])

    expect(del).not.toHaveBeenCalled()
  })

  it('borrar pasa las URL a del', async () => {
    await obtenerAlmacen().borrar(['https://blob.example/a.webp', 'https://blob.example/b.webp'])

    expect(del).toHaveBeenCalledWith(['https://blob.example/a.webp', 'https://blob.example/b.webp'], {
      token: 'token-de-prueba',
    })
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
