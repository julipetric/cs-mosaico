import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { listarParaPanel } from '@/db/obras'
import { exigirIngreso } from '../guardia'
import type { ObraDeLista } from '../buscar'
import { ListaObras } from '../componentes/ListaObras'

type Parametros = Promise<{ [clave: string]: string | string[] | undefined }>

async function Lista({ parametros }: { parametros: Parametros }) {
  await exigirIngreso()
  const obras = await listarParaPanel(await obtenerDb())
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
  const { guardada, aviso } = await parametros
  const guardadaEn = typeof guardada === 'string' ? obras.find((o) => o.id === guardada) : undefined
  const confirmacion = guardadaEn
    ? `Se guardó «${guardadaEn.titulo}».`
    : aviso === 'eliminada'
      ? 'Se eliminó la obra.'
      : null
  return <ListaObras obras={filas} confirmacion={confirmacion} />
}

export default function Obras({ searchParams }: { searchParams: Parametros }) {
  return (
    <Suspense fallback={<p role="status">Cargando las obras…</p>}>
      <Lista parametros={searchParams} />
    </Suspense>
  )
}
