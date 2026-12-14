import { readFile } from 'node:fs/promises'
import { asc, sql } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '@/db/conexion'
import { categorias, obras } from '@/db/esquema'
import { buscarPorId, crearCategoria, listarCategorias, listarParaPanel } from '@/db/obras'
import { crearDbDePrueba, idDeCategoria, obraDePrueba } from './ayuda'

const SEIS = ['guardianes', 'simbolos-de-fe', 'lajas', 'tutores', 'virgenes', 'cuadros-y-murales']

let db: Db

async function ejecutar(archivo: string) {
  const contenido = await readFile(`drizzle/${archivo}`, 'utf8')
  for (const sentencia of contenido.split('--> statement-breakpoint')) {
    await db.execute(sql.raw(sentencia))
  }
}

const migrar = () => ejecutar('0003_categorias_ceci.sql')

/** Base con las columnas vigentes y las categorías iniciales, sin obras. */
beforeEach(async () => {
  db = await crearDbDePrueba()
  await db.delete(categorias)
  await ejecutar('0001_categorias_iniciales.sql')
})

async function obraEn(categoria: string, titulo: string) {
  return obraDePrueba(db, { titulo, categoriaId: await idDeCategoria(db, categoria) })
}

async function categoriaDeCadaObra(): Promise<Record<string, string>> {
  const todas = await listarParaPanel(db)
  return Object.fromEntries(todas.map((o) => [o.slug, o.categoria.slug]))
}

describe('migración a las categorías nuevas', () => {
  it('deja las seis categorías en orden', async () => {
    await migrar()
    expect((await listarCategorias(db)).map((c) => c.slug)).toEqual(SEIS)
  })

  it('carga los valores', async () => {
    await migrar()
    const filas = await db
      .select({
        slug: categorias.slug,
        nombre: categorias.nombre,
        descripcion: categorias.descripcion,
        medidas: categorias.medidas,
        tiempoEncargo: categorias.tiempoEncargo,
      })
      .from(categorias)
      .orderBy(asc(categorias.orden))
    const vacia = { descripcion: null, medidas: null }
    expect(filas).toEqual([
      {
        slug: 'guardianes',
        nombre: 'Guardianes',
        descripcion: 'Cuneros para nacimiento o bautismo.',
        medidas: '12 × 15 cm',
        tiempoEncargo: '3 días',
      },
      { slug: 'simbolos-de-fe', nombre: 'Símbolos de fe', ...vacia, tiempoEncargo: '3 días' },
      { slug: 'lajas', nombre: 'Lajas', ...vacia, tiempoEncargo: '5 días' },
      { slug: 'tutores', nombre: 'Tutores', ...vacia, tiempoEncargo: '3 días' },
      { slug: 'virgenes', nombre: 'Vírgenes', ...vacia, tiempoEncargo: 'desde 10 días' },
      { slug: 'cuadros-y-murales', nombre: 'Cuadros y murales', ...vacia, tiempoEncargo: null },
    ])
  })

  it('reubica las obras', async () => {
    await obraEn('cruces', 'Cruz azul')
    await obraEn('nacimientos', 'Nacimiento verde')
    await obraEn('cuadros', 'Espíritu Santo con marco marrón')
    await obraEn('cuadros', 'Espíritu Santo con marco blanco')
    await obraEn('jardin', 'Flor azul')
    await obraEn('trabajos-a-pedido', 'Placa Colegio del Huerto')
    await obraEn('jardin', 'Portamangueras')
    const fanales = await obraEn('fanales', 'Dos fanales')
    await obraEn('cuadros', 'Sakura')
    await obraEn('corazones', 'Corazón con colibrí')
    await obraEn('trabajos-a-pedido', 'Hogar')

    await migrar()

    expect(await categoriaDeCadaObra()).toEqual({
      'cruz-azul': 'simbolos-de-fe',
      'nacimiento-verde': 'simbolos-de-fe',
      'espiritu-santo-con-marco-marron': 'simbolos-de-fe',
      'espiritu-santo-con-marco-blanco': 'simbolos-de-fe',
      'flor-azul': 'tutores',
      'placa-colegio-del-huerto': 'virgenes',
      portamangueras: 'cuadros-y-murales',
      'dos-fanales': 'cuadros-y-murales',
      sakura: 'cuadros-y-murales',
      'corazon-con-colibri': 'cuadros-y-murales',
      hogar: 'cuadros-y-murales',
    })
    const oculta = await buscarPorId(db, fanales.id)
    expect(oculta?.visible).toBe(false)
    expect(oculta?.fotos).toEqual(fanales.fotos)
    const visibles = (await listarParaPanel(db)).filter((o) => o.visible)
    expect(visibles).toHaveLength(10)
  })

  it('respeta lo que ya se movió', async () => {
    await obraEn('lajas', 'Portamangueras')
    await migrar()
    expect(await categoriaDeCadaObra()).toEqual({ portamangueras: 'lajas' })
  })

  it('tolera un slug nuevo ya creado', async () => {
    await crearCategoria(db, 'Tutores')
    await obraEn('jardin', 'Flor azul')
    await migrar()
    expect((await listarCategorias(db)).map((c) => c.slug)).toEqual(SEIS)
    expect(await categoriaDeCadaObra()).toEqual({ 'flor-azul': 'tutores' })
  })

  it('marca el ambiente', async () => {
    const titulos = [
      'Koi turquesa',
      'Koi naranja',
      'Koi blanco y negro',
      'Nuestra Señora del Carmen',
      'Faro de Esperanza',
      'Paternar',
      'Libélulas',
      'Lilium',
      'Hada rosada',
      'Hada celeste',
      'Margarita',
    ]
    for (const titulo of titulos) await obraEn('lajas', titulo)

    await migrar()

    const filas = await db.select({ slug: obras.slug, ambiente: obras.ambiente }).from(obras)
    expect(Object.fromEntries(filas.map((f) => [f.slug, f.ambiente]))).toEqual({
      'koi-turquesa': 'exterior',
      'koi-naranja': 'exterior',
      'koi-blanco-y-negro': 'exterior',
      'nuestra-senora-del-carmen': 'exterior',
      'faro-de-esperanza': 'exterior',
      paternar: 'exterior',
      libelulas: 'exterior',
      lilium: 'exterior',
      'hada-rosada': 'ambos',
      'hada-celeste': 'ambos',
      margarita: null,
    })
  })
})
