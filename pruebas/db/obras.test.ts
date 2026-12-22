import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Obra } from '@/dominio/obra'
import type { Db } from '@/db/conexion'
import { fotos, obras } from '@/db/esquema'
import {
  FotoInvalida,
  ObraInexistente,
  agregarFoto,
  buscarPorId,
  cambiarObra,
  crearCategoria,
  editarObra,
  eliminarObra,
  listarCategorias,
  listarParaPanel,
  quitarFotosSueltas,
  registrarVenta,
  type DatosObra,
} from '@/db/obras'
import {
  categoriasConObrasEn,
  obraPorSlugEn,
  obrasDestacadasEn,
  obrasParecidasEn,
  obrasVisiblesEn,
} from '@/db/publico'
import { crearDbDePrueba, fotoSuelta, idDeCategoria, obraDePrueba } from './ayuda'

let db: Db

beforeEach(async () => {
  db = await crearDbDePrueba()
})

/** Ubica la obra en el tiempo para que el orden por antigüedad sea determinista. */
async function fechar(id: string, dias: number) {
  await db
    .update(obras)
    .set({ creadaEn: new Date(Date.UTC(2026, 0, 31 - dias)) })
    .where(eq(obras.id, id))
}

describe('categorías', () => {
  it('las migraciones dejan las 6 categorías, en orden', async () => {
    const nombres = (await listarCategorias(db)).map((c) => c.nombre)
    expect(nombres).toEqual([
      'Guardianes',
      'Símbolos de fe',
      'Lajas',
      'Tutores',
      'Vírgenes',
      'Cuadros y murales',
    ])
  })

  it('crearCategoria con nombre repetido devuelve la existente', async () => {
    const nueva = await crearCategoria(db, 'Mandalas')
    const repetida = await crearCategoria(db, ' mandalas ')
    expect(repetida.id).toBe(nueva.id)
    const lajas = await crearCategoria(db, 'Lajas')
    expect(lajas.slug).toBe('lajas')
    expect(await listarCategorias(db)).toHaveLength(7)
  })

  it('crearCategoria rechaza un nombre vacío', async () => {
    await expect(crearCategoria(db, '   ')).rejects.toThrow()
  })
})

describe('crear y editar', () => {
  it('crea dos obras "Hogar" con slugs hogar y hogar-2', async () => {
    const a = await obraDePrueba(db)
    const b = await obraDePrueba(db)
    expect([a.slug, b.slug]).toEqual(['hogar', 'hogar-2'])
  })

  it('dos altas simultáneas con el mismo título no chocan', async () => {
    const [a, b, c] = await Promise.all([
      obraDePrueba(db),
      obraDePrueba(db),
      obraDePrueba(db),
    ])
    expect([a.slug, b.slug, c.slug].sort()).toEqual(['hogar', 'hogar-2', 'hogar-3'])
  })

  it('un título sin letras ni números usa el slug base "obra"', async () => {
    const a = await obraDePrueba(db, { titulo: '***' })
    const b = await obraDePrueba(db, { titulo: '¿¿??' })
    expect([a.slug, b.slug]).toEqual(['obra', 'obra-2'])
  })

  it('editar el título conserva el slug', async () => {
    const obra = await obraDePrueba(db)
    const { obra: editada } = await editarObra(db, obra.id, {
      ...datosDe(obra),
      titulo: 'Otro nombre',
    })
    expect(editada.titulo).toBe('Otro nombre')
    expect(editada.slug).toBe('hogar')
  })

  it('el estado no disponible guarda stock null y disponible parte de 1', async () => {
    const obra = await obraDePrueba(db, { estado: 'por_encargo', stock: 5 })
    expect(obra.stock).toBeNull()
    const { obra: disponible } = await editarObra(db, obra.id, {
      ...datosDe(obra),
      estado: 'disponible',
      stock: null,
    })
    expect(disponible.stock).toBe(1)
  })

  it('el orden de fotoIds define la principal', async () => {
    const f1 = await fotoSuelta(db, 1)
    const f2 = await fotoSuelta(db, 2)
    const f3 = await fotoSuelta(db, 3)
    const obra = await obraDePrueba(db, { fotoIds: [f2.id, f3.id, f1.id] })
    expect(obra.fotos.map((f) => f.id)).toEqual([f2.id, f3.id, f1.id])
    expect(obra.fotos.map((f) => f.orden)).toEqual([0, 1, 2])

    const { obra: reordenada } = await editarObra(db, obra.id, {
      ...datosDe(obra),
      fotoIds: [f1.id, f2.id, f3.id],
    })
    expect(reordenada.fotos[0].id).toBe(f1.id)
  })

  it('una foto de otra obra en fotoIds lanza error', async () => {
    const ajena = await obraDePrueba(db)
    await expect(obraDePrueba(db, { titulo: 'Otra', fotoIds: [ajena.fotos[0].id] })).rejects.toThrow(
      FotoInvalida,
    )
    const propia = await obraDePrueba(db, { titulo: 'Propia' })
    await expect(
      editarObra(db, propia.id, { ...datosDe(propia), fotoIds: [ajena.fotos[0].id] }),
    ).rejects.toThrow(FotoInvalida)
    // La obra ajena no perdió su foto ni la propia cambió.
    expect((await buscarPorId(db, ajena.id))?.fotos).toHaveLength(1)
    expect((await buscarPorId(db, propia.id))?.fotos).toHaveLength(1)
  })

  it('una foto inexistente o repetida en fotoIds lanza error', async () => {
    const f = await fotoSuelta(db)
    await expect(
      obraDePrueba(db, { fotoIds: ['00000000-0000-4000-8000-000000000000'] }),
    ).rejects.toThrow(FotoInvalida)
    await expect(obraDePrueba(db, { fotoIds: [f.id, f.id] })).rejects.toThrow(FotoInvalida)
  })

  it('editar sin una foto la devuelve en fotosQuitadas', async () => {
    const f1 = await fotoSuelta(db, 1)
    const f2 = await fotoSuelta(db, 2)
    const obra = await obraDePrueba(db, { fotoIds: [f1.id, f2.id] })
    const { obra: editada, fotosQuitadas } = await editarObra(db, obra.id, {
      ...datosDe(obra),
      fotoIds: [f1.id],
    })
    expect(fotosQuitadas.map((f) => f.id)).toEqual([f2.id])
    expect(editada.fotos.map((f) => f.id)).toEqual([f1.id])
    expect(await db.select().from(fotos).where(eq(fotos.id, f2.id))).toHaveLength(0)
  })

  it('eliminar devuelve todas las fotos y borra la obra', async () => {
    const f1 = await fotoSuelta(db, 1)
    const f2 = await fotoSuelta(db, 2)
    const obra = await obraDePrueba(db, { fotoIds: [f1.id, f2.id] })
    const devueltas = await eliminarObra(db, obra.id)
    expect(devueltas.map((f) => f.id).sort()).toEqual([f1.id, f2.id].sort())
    expect(await buscarPorId(db, obra.id)).toBeNull()
    expect(await db.select().from(fotos)).toHaveLength(0)
  })

  it('listarParaPanel incluye las ocultas, las más nuevas primero', async () => {
    const vieja = await obraDePrueba(db, { titulo: 'Vieja', visible: false })
    const nueva = await obraDePrueba(db, { titulo: 'Nueva' })
    await fechar(vieja.id, 5)
    await fechar(nueva.id, 1)
    expect((await listarParaPanel(db)).map((o) => o.titulo)).toEqual(['Nueva', 'Vieja'])
  })
})

describe('cambios rápidos y ventas', () => {
  it('pasar de vendida a disponible deja stock 1', async () => {
    const obra = await obraDePrueba(db, { estado: 'vendida' })
    const cambiada = await cambiarObra(db, obra.id, { estado: 'disponible' })
    expect(cambiada.estado).toBe('disponible')
    expect(cambiada.stock).toBe(1)
  })

  it('pasar a vendida deja stock null y conserva el precio', async () => {
    const obra = await obraDePrueba(db, { estado: 'disponible', stock: 3, precio: 45000 })
    const cambiada = await cambiarObra(db, obra.id, { estado: 'vendida' })
    expect(cambiada.stock).toBeNull()
    expect(cambiada.precio).toBe(45000)
  })

  it('cambiar precio u ocultar no toca el stock', async () => {
    const obra = await obraDePrueba(db, { estado: 'disponible', stock: 3 })
    const cambiada = await cambiarObra(db, obra.id, { precio: 1000, visible: false })
    expect(cambiada).toMatchObject({ precio: 1000, visible: false, stock: 3, estado: 'disponible' })
  })

  it('registrarVenta descuenta una pieza y al llegar a 0 queda vendida', async () => {
    const obra = await obraDePrueba(db, { estado: 'disponible', stock: 2 })
    expect(await registrarVenta(db, obra.id)).toMatchObject({ estado: 'disponible', stock: 1 })
    expect(await registrarVenta(db, obra.id)).toMatchObject({ estado: 'vendida', stock: null })
  })

  it('dos ventas simultáneas con stock 1 terminan en vendida, stock null y sin error', async () => {
    const obra = await obraDePrueba(db, { estado: 'disponible', stock: 1 })
    const resultados = await Promise.all([registrarVenta(db, obra.id), registrarVenta(db, obra.id)])
    for (const r of resultados) expect(r).toMatchObject({ estado: 'vendida', stock: null })
    expect(await buscarPorId(db, obra.id)).toMatchObject({ estado: 'vendida', stock: null })
  })

  it('dos guardados simultáneos con la misma foto suelta: el segundo lanza FotoInvalida', async () => {
    const foto = await fotoSuelta(db, 50)
    const resultados = await Promise.allSettled([
      obraDePrueba(db, { titulo: 'Primera', fotoIds: [foto.id] }),
      obraDePrueba(db, { titulo: 'Segunda', fotoIds: [foto.id] }),
    ])
    expect(resultados.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
    const rechazo = resultados.find((r) => r.status === 'rejected')
    expect((rechazo as PromiseRejectedResult).reason).toBeInstanceOf(FotoInvalida)
  })

  it('vender una obra por encargo no la cambia', async () => {
    const obra = await obraDePrueba(db, { estado: 'por_encargo' })
    expect(await registrarVenta(db, obra.id)).toMatchObject({ estado: 'por_encargo', stock: null })
  })

  it('una obra inexistente lanza ObraInexistente', async () => {
    const id = '00000000-0000-4000-8000-000000000000'
    const base = datosVacios(await idDeCategoria(db, 'lajas'))
    await expect(editarObra(db, id, base)).rejects.toThrow(ObraInexistente)
    await expect(cambiarObra(db, id, { visible: false })).rejects.toThrow(ObraInexistente)
    await expect(registrarVenta(db, id)).rejects.toThrow(ObraInexistente)
    await expect(eliminarObra(db, id)).rejects.toThrow(ObraInexistente)
    await expect(registrarVenta(db, 'no-es-un-id')).rejects.toThrow(ObraInexistente)
    expect(await buscarPorId(db, 'no-es-un-id')).toBeNull()
  })
})

describe('fotos sueltas', () => {
  it('quitarFotosSueltas borra sólo las sin obra anteriores a la fecha', async () => {
    const suelta = await fotoSuelta(db, 1)
    const obra = await obraDePrueba(db)
    const quitadas = await quitarFotosSueltas(db, new Date(Date.now() + 60_000))
    expect(quitadas.map((f) => f.id)).toEqual([suelta.id])
    expect((await buscarPorId(db, obra.id))?.fotos).toHaveLength(1)
    expect(await quitarFotosSueltas(db, new Date(Date.now() - 60_000))).toEqual([])
  })

  it('agregarFoto deja la foto sin obra, sin texto alternativo', async () => {
    const f = await agregarFoto(db, {
      ancho: 10,
      alto: 20,
      url480: 'a',
      url960: 'b',
      url1800: 'c',
    })
    expect(f).toMatchObject({ orden: 0, alt: null, ancho: 10, alto: 20 })
    const [fila] = await db.select().from(fotos).where(eq(fotos.id, f.id))
    expect(fila.obraId).toBeNull()
  })
})

describe('consultas públicas', () => {
  it('una obra oculta no aparece en visibles, destacadas, parecidas ni por slug', async () => {
    const oculta = await obraDePrueba(db, { titulo: 'Oculta', visible: false, destacada: true })
    const visible = await obraDePrueba(db, { titulo: 'Visible' })
    expect((await obrasVisiblesEn(db)).map((o) => o.id)).toEqual([visible.id])
    expect(await obrasDestacadasEn(db)).toEqual([])
    expect(await obrasParecidasEn(db, visible)).toEqual([])
    expect(await obraPorSlugEn(db, oculta.slug)).toBeNull()
    expect((await obraPorSlugEn(db, visible.slug))?.id).toBe(visible.id)
    expect(await obraPorSlugEn(db, 'no-existe')).toBeNull()
  })

  it('orden de visibles: destacadas, luego disponibles y por encargo, luego vendidas; más nuevas primero', async () => {
    const crear = async (titulo: string, extra: Partial<DatosObra>, dias: number) => {
      const o = await obraDePrueba(db, { titulo, ...extra })
      await fechar(o.id, dias)
    }
    await crear('vendida-nueva', { estado: 'vendida' }, 1)
    await crear('encargo-vieja', { estado: 'por_encargo' }, 9)
    await crear('disponible-nueva', { estado: 'disponible' }, 2)
    await crear('destacada-vieja', { destacada: true }, 8)
    await crear('vendida-vieja', { estado: 'vendida' }, 7)
    await crear('destacada-nueva', { destacada: true }, 3)
    const titulos = (await obrasVisiblesEn(db)).map((o) => o.titulo)
    expect(titulos).toEqual([
      'destacada-nueva',
      'destacada-vieja',
      'disponible-nueva',
      'encargo-vieja',
      'vendida-nueva',
      'vendida-vieja',
    ])
  })

  it('obrasVisibles filtra por el slug de la categoría', async () => {
    await obraDePrueba(db, { titulo: 'Laja' })
    const cruz = await obraDePrueba(db, {
      titulo: 'Cruz',
      categoriaId: await idDeCategoria(db, 'simbolos-de-fe'),
    })
    expect((await obrasVisiblesEn(db, 'simbolos-de-fe')).map((o) => o.id)).toEqual([cruz.id])
    expect(await obrasVisiblesEn(db, 'inexistente')).toEqual([])
  })

  it('destacadas devuelve como máximo 9, las más nuevas', async () => {
    for (let i = 0; i < 11; i++) {
      const o = await obraDePrueba(db, { titulo: `Obra ${i}`, destacada: true })
      await fechar(o.id, 20 - i)
    }
    await obraDePrueba(db, { titulo: 'No destacada' })
    const destacadas = await obrasDestacadasEn(db)
    expect(destacadas).toHaveLength(9)
    expect(destacadas[0].titulo).toBe('Obra 10')
    expect(destacadas.every((o) => o.destacada)).toBe(true)
  })

  it('destacadas: las 9 más nuevas, sin importar el estado', async () => {
    const vendida = await obraDePrueba(db, { titulo: 'Vendida nueva', destacada: true, estado: 'vendida' })
    await fechar(vendida.id, 1)
    for (let i = 0; i < 9; i++) {
      const o = await obraDePrueba(db, { titulo: `Disponible ${i}`, destacada: true, estado: 'disponible' })
      await fechar(o.id, 10 + i)
    }
    const destacadas = await obrasDestacadasEn(db)
    expect(destacadas).toHaveLength(9)
    expect(destacadas[0].titulo).toBe('Vendida nueva')
    expect(destacadas.map((o) => o.titulo)).not.toContain('Disponible 8')
  })

  it('parecidas: como máximo 4 de la misma categoría, sin la obra misma', async () => {
    const base = await obraDePrueba(db, { titulo: 'Base' })
    for (let i = 0; i < 5; i++) await obraDePrueba(db, { titulo: `Hermana ${i}` })
    await obraDePrueba(db, { titulo: 'Cruz', categoriaId: await idDeCategoria(db, 'simbolos-de-fe') })
    const parecidas = await obrasParecidasEn(db, base)
    expect(parecidas).toHaveLength(4)
    expect(parecidas.map((o) => o.id)).not.toContain(base.id)
    expect(parecidas.every((o) => o.categoria.slug === 'lajas')).toBe(true)
  })

  it('parecidas: son las que siguen a la obra, y desde la última se vuelve a la primera', async () => {
    const creadas: Obra[] = []
    for (let i = 0; i < 6; i++) {
      const o = await obraDePrueba(db, { titulo: `Obra ${i}` })
      await fechar(o.id, i + 1)
      creadas.push(o)
    }
    const titulos = async (i: number) =>
      (await obrasParecidasEn(db, creadas[i])).map((o) => o.titulo)
    expect(await titulos(0)).toEqual(['Obra 1', 'Obra 2', 'Obra 3', 'Obra 4'])
    expect(await titulos(4)).toEqual(['Obra 5', 'Obra 0', 'Obra 1', 'Obra 2'])
  })

  it('categoriasConObras omite las vacías y las que sólo tienen obras ocultas', async () => {
    await obraDePrueba(db, { titulo: 'Laja' })
    await obraDePrueba(db, {
      titulo: 'Cruz oculta',
      visible: false,
      categoriaId: await idDeCategoria(db, 'simbolos-de-fe'),
    })
    expect((await categoriasConObrasEn(db)).map((c) => c.slug)).toEqual(['lajas'])
  })

  it('las obras llegan con fotos ordenadas y creadaEn como Date', async () => {
    const f1 = await fotoSuelta(db, 1)
    const f2 = await fotoSuelta(db, 2)
    await obraDePrueba(db, { fotoIds: [f2.id, f1.id] })
    const [obra] = await obrasVisiblesEn(db)
    expect(obra.creadaEn).toBeInstanceOf(Date)
    expect(obra.fotos.map((f) => f.id)).toEqual([f2.id, f1.id])
    expect(obra.categoria.nombre).toBe('Lajas')
  })
})

function datosDe(o: Awaited<ReturnType<typeof obraDePrueba>>): DatosObra {
  return {
    titulo: o.titulo,
    categoriaId: o.categoria.id,
    descripcion: o.descripcion,
    medidas: o.medidas,
    tiempoEncargo: o.tiempoEncargo,
    ambiente: o.ambiente,
    precio: o.precio,
    estado: o.estado,
    stock: o.stock,
    destacada: o.destacada,
    visible: o.visible,
    fotoIds: o.fotos.map((f) => f.id),
  }
}

function datosVacios(categoriaId: string): DatosObra {
  return {
    titulo: 'X',
    categoriaId,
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
}

describe('tiempo de encargo y ambiente', () => {
  it('se guardan al crear y al editar', async () => {
    const creada = await obraDePrueba(db, { tiempoEncargo: '10 días', ambiente: 'exterior' })
    expect(creada).toMatchObject({ tiempoEncargo: '10 días', ambiente: 'exterior' })
    const { obra } = await editarObra(db, creada.id, {
      ...datosDe(creada),
      tiempoEncargo: null,
      ambiente: 'ambos',
    })
    expect(obra).toMatchObject({ tiempoEncargo: null, ambiente: 'ambos' })
  })

  it('la obra llega con los detalles de su categoría', async () => {
    const obra = await obraDePrueba(db, { categoriaId: await idDeCategoria(db, 'guardianes') })
    expect(obra.categoria).toMatchObject({
      descripcion: 'Cuneros para nacimiento o bautismo.',
      medidas: '12 × 15 cm',
      tiempoEncargo: '3 días',
    })
  })
})
