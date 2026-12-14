import { crearDbPglite, type Db } from '@/db/conexion'
import { agregarFoto, crearObra, type DatosObra } from '@/db/obras'
import { listarCategorias } from '@/db/obras'

/** Base PGlite en memoria con las migraciones aplicadas. */
export function crearDbDePrueba(): Promise<Db> {
  return crearDbPglite()
}

export async function idDeCategoria(db: Db, slug: string): Promise<string> {
  const categoria = (await listarCategorias(db)).find((c) => c.slug === slug)
  if (!categoria) throw new Error(`No existe la categoría ${slug}`)
  return categoria.id
}

export async function fotoSuelta(db: Db, n = 1) {
  return agregarFoto(db, {
    ancho: 800,
    alto: 600,
    url480: `https://almacen/${n}-480.webp`,
    url960: `https://almacen/${n}-960.webp`,
    url1800: `https://almacen/${n}-1800.webp`,
  })
}

/** Alta de una obra con una foto, a menos que se indiquen otros datos. */
export async function obraDePrueba(db: Db, cambios: Partial<DatosObra> = {}) {
  const base: DatosObra = {
    titulo: 'Hogar',
    categoriaId: await idDeCategoria(db, 'lajas'),
    descripcion: null,
    medidas: null,
    tiempoEncargo: null,
    ambiente: null,
    precio: null,
    estado: 'por_encargo',
    stock: null,
    destacada: false,
    visible: true,
    fotoIds: [],
  }
  const datos = { ...base, ...cambios }
  if (cambios.fotoIds === undefined) datos.fotoIds = [(await fotoSuelta(db)).id]
  return crearObra(db, datos)
}
