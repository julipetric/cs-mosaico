import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { listarCategorias, listarParaPanel } from '@/db/obras'
import { exigirIngreso } from '../guardia'
import type { ObraDeLista } from '../buscar'
import { ListaObras } from '../componentes/ListaObras'

type Parametros = Promise<{ [clave: string]: string | string[] | undefined }>

async function Lista({ parametros }: { parametros: Parametros }) {
  await exigirIngreso()
  const db = await obtenerDb()
  const { guardada, aviso, categoria } = await parametros
  // `categoria` es el slug de una categoría existente; cualquier otro valor se ignora y la
  // lista sale completa.
  const filtro =
    typeof categoria === 'string' ? (await listarCategorias(db)).find((c) => c.slug === categoria) : undefined
  const todas = await listarParaPanel(db)
  const obras = filtro ? todas.filter((o) => o.categoria.id === filtro.id) : todas
  const filas: ObraDeLista[] = obras.map((o) => ({
    id: o.id,
    titulo: o.titulo,
    categoria: o.categoria.nombre,
    estado: o.estado,
    stock: o.stock,
    precio: o.precio,
    visible: o.visible,
    foto: o.fotos[0] ? { url: o.fotos[0].url480, alt: '' } : null,
  }))
  // El editor vuelve a la lista con `guardada=<id>` o `aviso=eliminada`; el texto sale de la
  // base y de esta tabla, nunca de lo que traiga el enlace.
  const guardadaEn = typeof guardada === 'string' ? todas.find((o) => o.id === guardada) : undefined
  const confirmacion = guardadaEn
    ? `Se guardó «${guardadaEn.titulo}».`
    : aviso === 'eliminada'
      ? 'Se eliminó la obra.'
      : null
  return <ListaObras obras={filas} confirmacion={confirmacion} categoria={filtro?.nombre ?? null} />
}

export default function Obras({ searchParams }: { searchParams: Parametros }) {
  return (
    <Suspense fallback={<p role="status">Cargando las obras…</p>}>
      <Lista parametros={searchParams} />
    </Suspense>
  )
}
