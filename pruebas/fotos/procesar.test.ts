import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import type { Almacen } from '@/fotos/almacen'
import { FotoInvalida, borrarFotos, procesarFoto, subirFoto } from '@/fotos/procesar'

const CUATRO_MB = 4 * 1024 * 1024

/** Imagen JPEG de prueba, con la orientación EXIF o los metadatos EXIF que se indiquen. */
async function jpeg(
  ancho: number,
  alto: number,
  opciones: { orientacion?: number; exif?: Record<string, Record<string, string>> } = {},
): Promise<Buffer> {
  let imagen = sharp({
    create: { width: ancho, height: alto, channels: 3, background: '#1b4db3' },
  })
  if (opciones.orientacion) imagen = imagen.withMetadata({ orientation: opciones.orientacion })
  if (opciones.exif) imagen = imagen.withExif(opciones.exif)
  return imagen.jpeg().toBuffer()
}

describe('procesarFoto', () => {
  it('endereza según EXIF', async () => {
    const entrada = await jpeg(400, 300, { orientacion: 6 })

    const salida = await procesarFoto(entrada)

    expect(salida.ancho).toBe(300)
    expect(salida.alto).toBe(400)
  })

  it('quita los metadatos', async () => {
    const entrada = await jpeg(400, 300, {
      exif: {
        IFD0: { Make: 'Samsung' },
        IFD3: { GPSLatitude: '34/1,36/1,0/1', GPSLatitudeRef: 'S' },
      },
    })
    expect((await sharp(entrada).metadata()).exif).toBeDefined()

    const salida = await procesarFoto(entrada)

    for (const tamano of [480, 960, 1800] as const) {
      const metadatos = await sharp(salida.tamanos[tamano]).metadata()
      expect(metadatos.exif).toBeUndefined()
    }
  })

  it('no agranda', async () => {
    const salida = await procesarFoto(await jpeg(700, 500))

    const anchos = await Promise.all(
      ([480, 960, 1800] as const).map(async (t) => (await sharp(salida.tamanos[t]).metadata()).width),
    )
    expect(anchos).toEqual([480, 700, 700])
  })

  it('acepta una foto de exactamente 4 MB', async () => {
    const base = await jpeg(200, 200)
    const entrada = Buffer.concat([base, Buffer.alloc(CUATRO_MB - base.length)])

    await expect(procesarFoto(entrada)).resolves.toBeDefined()
  })

  it('rechaza más de 4 MB', async () => {
    const entrada = Buffer.alloc(CUATRO_MB + 1)

    await expect(procesarFoto(entrada)).rejects.toBeInstanceOf(FotoInvalida)
  })

  it('rechaza lo que no es imagen', async () => {
    await expect(procesarFoto(Buffer.from('esto es un texto'))).rejects.toBeInstanceOf(FotoInvalida)
  })

  it('reduce por ancho: un retrato de 1500x2000 da anchos de 480, 960 y 1500', async () => {
    const salida = await procesarFoto(await jpeg(1500, 2000))

    const anchos = await Promise.all(
      ([480, 960, 1800] as const).map(async (t) => (await sharp(salida.tamanos[t]).metadata()).width),
    )
    expect(anchos).toEqual([480, 960, 1500])
  })

  it('rechaza una imagen de más de 50 megapíxeles aunque pese poco', async () => {
    const entrada = await sharp({
      create: { width: 8000, height: 7000, channels: 3, background: '#1b4db3' },
    })
      .png()
      .toBuffer()
    expect(entrada.length).toBeLessThan(CUATRO_MB)

    await expect(procesarFoto(entrada)).rejects.toBeInstanceOf(FotoInvalida)
  })

  it('rechaza formatos que no son JPEG, PNG ni WebP', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100"/></svg>',
    )

    await expect(procesarFoto(svg)).rejects.toBeInstanceOf(FotoInvalida)
  })

  it('acepta PNG y WebP', async () => {
    const png = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#2a9fb0' } })
      .png()
      .toBuffer()
    const webp = await sharp(png).webp().toBuffer()

    await expect(procesarFoto(png)).resolves.toMatchObject({ ancho: 300, alto: 200 })
    await expect(procesarFoto(webp)).resolves.toMatchObject({ ancho: 300, alto: 200 })
  })

  it('rechaza una imagen truncada', async () => {
    const completa = await jpeg(700, 500)
    const truncada = completa.subarray(0, Math.floor(completa.length / 2))

    const error = await procesarFoto(truncada).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(FotoInvalida)
    expect((error as FotoInvalida).cause).toBeDefined()
  })
})

/** Almacén en memoria que registra lo guardado y puede fallar en una subida dada. */
function almacenEnMemoria(fallaEn?: number) {
  const guardados = new Map<string, Buffer>()
  const borrados: string[][] = []
  let intentos = 0
  const almacen: Almacen = {
    async guardar(ruta, datos) {
      intentos++
      if (intentos === fallaEn) throw new Error('sin cuota')
      guardados.set(ruta, datos)
      return `https://almacen/${ruta}`
    },
    async borrar(urls) {
      borrados.push(urls)
    },
  }
  return { almacen, guardados, borrados }
}

describe('subirFoto', () => {
  it('guarda los tres tamaños bajo una carpeta propia de la foto', async () => {
    const { almacen, guardados } = almacenEnMemoria()

    const foto = await subirFoto(await jpeg(700, 500), almacen)

    const carpetas = [...guardados.keys()].map((ruta) => ruta.split('/')[1])
    expect(new Set(carpetas).size).toBe(1)
    expect(foto.url480).toBe(`https://almacen/obras/${carpetas[0]}/480.webp`)
    expect(foto.url960).toBe(`https://almacen/obras/${carpetas[0]}/960.webp`)
    expect(foto.url1800).toBe(`https://almacen/obras/${carpetas[0]}/1800.webp`)
    expect([foto.ancho, foto.alto]).toEqual([700, 500])
  })

  it('si una subida falla, borra las ya guardadas y vuelve a lanzar el error', async () => {
    const { almacen, guardados, borrados } = almacenEnMemoria(2)

    await expect(subirFoto(await jpeg(700, 500), almacen)).rejects.toThrow('sin cuota')
    const [guardada] = guardados.keys()
    expect(borrados).toEqual([[`https://almacen/${guardada}`]])
  })
})

describe('borrarFotos', () => {
  it('borra los tres tamaños de cada foto y no toca el almacén si no hay fotos', async () => {
    const { almacen, borrados } = almacenEnMemoria()
    const foto = {
      id: 'f1',
      orden: 0,
      ancho: 1,
      alto: 1,
      url480: 'https://almacen/a/480.webp',
      url960: 'https://almacen/a/960.webp',
      url1800: 'https://almacen/a/1800.webp',
      alt: null,
    }

    await borrarFotos([foto], almacen)
    await borrarFotos([], almacen)

    expect(borrados).toEqual([[foto.url480, foto.url960, foto.url1800]])
  })
})
