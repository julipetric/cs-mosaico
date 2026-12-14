import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { listarCategorias } from '@/db/obras'
import { exigirIngreso } from '../../../guardia'
import { EditorObra } from '../../../componentes/EditorObra'

async function Formulario() {
  await exigirIngreso()
  const categorias = await listarCategorias(await obtenerDb())
  return <EditorObra categorias={categorias} />
}

export default function NuevaObra() {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <Formulario />
    </Suspense>
  )
}
