import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { del, put } from '@vercel/blob'

/** Guarda y borra archivos de fotos. Las URL que devuelve son las que se guardan en la base. */
export interface Almacen {
  guardar(ruta: string, datos: Buffer): Promise<string>
  borrar(urls: string[]): Promise<void>
}

const PREFIJO_LOCAL = '/_local/'
const RAIZ_LOCAL = join(process.cwd(), 'public', '_local')
const UN_ANO = 365 * 24 * 60 * 60

/**
 * Con BLOB_READ_WRITE_TOKEN las fotos van a Vercel Blob. Sin él, a `public/_local/` en
 * desarrollo. En Vercel la falta del token es un error de configuración: las fotos no
 * pueden quedar en el disco efímero de la función.
 */
export function obtenerAlmacen(): Almacen {
  if (process.env.BLOB_READ_WRITE_TOKEN) return almacenVercelBlob()
  if (process.env.VERCEL) {
    throw new Error(
      'Falta la variable de entorno BLOB_READ_WRITE_TOKEN: en Vercel las fotos se guardan en Vercel Blob',
    )
  }
  return crearAlmacenLocal()
}

/** Las fotos se publican con caché de un año: cada foto tiene un UUID propio y nunca cambia. */
function almacenVercelBlob(): Almacen {
  // El token se pasa explícito: sin él @vercel/blob prefiere VERCEL_OIDC_TOKEN y
  // BLOB_STORE_ID, y las fotos podrían ir a un almacén distinto del configurado.
  const token = process.env.BLOB_READ_WRITE_TOKEN
  return {
    async guardar(ruta, datos) {
      const { url } = await put(ruta, datos, {
        access: 'public',
        contentType: 'image/webp',
        cacheControlMaxAge: UN_ANO,
        token,
      })
      return url
    },
    async borrar(urls) {
      if (urls.length > 0) await del(urls, { token })
    },
  }
}

/**
 * Las URL locales son rutas relativas a `raiz` con el prefijo `/_local/`. Toda ruta, al
 * guardar o al borrar, se resuelve dentro de `raiz`; las que salen de ella (con `..`) se
 * rechazan antes de tocar el disco.
 */
export function crearAlmacenLocal(raiz: string = RAIZ_LOCAL): Almacen {
  return {
    async guardar(ruta, datos) {
      const destino = destinoDentro(raiz, ruta)
      await mkdir(dirname(destino), { recursive: true })
      await writeFile(destino, datos)
      return PREFIJO_LOCAL + ruta
    },
    async borrar(urls) {
      const destinos = urls.map((url) => {
        if (!url.startsWith(PREFIJO_LOCAL)) {
          throw new Error(`La URL no es local y no se puede borrar aquí: ${url}`)
        }
        return destinoDentro(raiz, url.slice(PREFIJO_LOCAL.length))
      })
      for (const destino of destinos) {
        await rm(destino, { force: true })
      }
    },
  }
}

function destinoDentro(raiz: string, ruta: string): string {
  const base = resolve(raiz)
  const destino = resolve(base, ruta)
  if (!destino.startsWith(base + sep)) {
    throw new Error(`La ruta sale de la carpeta de fotos: ${ruta}`)
  }
  return destino
}
