import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { listarParaPanel } from '@/db/obras'
import { exigirIngreso } from '../guardia'
import type { ObraDeLista } from '../buscar'
import { ListaObras } from '../componentes/ListaObras'

async function Lista() {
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
  return <ListaObras obras={filas} />
}

export default function Obras() {
  return (
    <Suspense fallback={<p role="status">Cargando las obras…</p>}>
      <Lista />
    </Suspense>
  )
}
