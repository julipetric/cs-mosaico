import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { buscarPorId, listarCategorias } from '@/db/obras'
import { exigirIngreso } from '../../../guardia'
import { EditorObra, type ObraDeEditor } from '../../../componentes/EditorObra'
import { ObraNoEncontrada } from '../../../componentes/ObraNoEncontrada'

async function Formulario({ params }: { params: Promise<{ id: string }> }) {
  await exigirIngreso()
  const { id } = await params
  const db = await obtenerDb()
  const obra = await buscarPorId(db, id)
  if (!obra) return <ObraNoEncontrada />
  const categorias = await listarCategorias(db)
  const datos: ObraDeEditor = {
    id: obra.id,
    slug: obra.slug,
    titulo: obra.titulo,
    categoriaId: obra.categoria.id,
    estado: obra.estado,
    precio: obra.precio,
    stock: obra.stock,
    medidas: obra.medidas,
    tiempoEncargo: obra.tiempoEncargo,
    ambiente: obra.ambiente,
    descripcion: obra.descripcion,
    destacada: obra.destacada,
    visible: obra.visible,
    fotos: obra.fotos.map((f) => ({ id: f.id, url480: f.url480, ancho: f.ancho, alto: f.alto })),
  }
  return <EditorObra obra={datos} categorias={categorias} />
}

export default function EditarObra({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <Formulario params={params} />
    </Suspense>
  )
}
