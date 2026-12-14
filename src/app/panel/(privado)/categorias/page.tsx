import { Suspense } from 'react'
import { obtenerDb } from '@/db/conexion'
import { contarObrasPorCategoria, listarCategorias } from '@/db/obras'
import { exigirIngreso } from '../../guardia'
import { ListaCategorias, type CategoriaDeLista } from '../../componentes/ListaCategorias'

async function Categorias() {
  await exigirIngreso()
  const db = await obtenerDb()
  const [categorias, cuentas] = await Promise.all([listarCategorias(db), contarObrasPorCategoria(db)])
  const filas: CategoriaDeLista[] = categorias.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    slug: c.slug,
    descripcion: c.descripcion,
    medidas: c.medidas,
    tiempoEncargo: c.tiempoEncargo,
    obras: cuentas[c.id] ?? 0,
  }))
  return <ListaCategorias categorias={filas} />
}

export default function PaginaCategorias() {
  return (
    <Suspense fallback={<p role="status">Cargando las categorías…</p>}>
      <Categorias />
    </Suspense>
  )
}
