import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { GrillaObras } from '@/componentes/GrillaObras'
import { categoriasConObras, obrasVisibles } from '@/db/publico'
import estilos from './obras.module.css'

type Parametros = Promise<{ categoria?: string | string[] }>

/** El filtro viaja en `?categoria=<slug>`; con el parámetro repetido vale el primero. */
async function categoriaPedida(searchParams: Parametros): Promise<string | undefined> {
  const { categoria } = await searchParams
  const valor = Array.isArray(categoria) ? categoria[0] : categoria
  return valor ? valor : undefined
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Parametros
}): Promise<Metadata> {
  const slug = await categoriaPedida(searchParams)
  const categoria = slug ? (await categoriasConObras()).find((c) => c.slug === slug) : undefined
  return {
    title: categoria ? `Obras: ${categoria.nombre}` : 'Obras',
    description: categoria
      ? `${categoria.nombre}: mosaicos hechos a mano por Ceci Schaller.`
      : 'Todos los mosaicos de Ceci Schaller: lajas, cuadros, vírgenes, guardianes y más.',
  }
}

export default function Obras({ searchParams }: { searchParams: Parametros }) {
  return (
    <div className={estilos.pagina}>
      <h1>Obras</h1>
      {/* Los filtros dependen de la consulta de la dirección: se resuelven al pedir la página. */}
      <Suspense fallback={<div className={estilos.reserva} aria-hidden="true" />}>
        <Catalogo searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  const pedida = await categoriaPedida(searchParams)
  const categorias = await categoriasConObras()
  // Una categoría que no existe o no tiene obras visibles se comporta como una vacía.
  const conocida = pedida !== undefined && categorias.some((c) => c.slug === pedida)
  const obras = pedida === undefined || conocida ? await obrasVisibles(pedida) : []

  return (
    <>
      {categorias.length > 0 && (
        <nav className={estilos.categorias} aria-label="Categorías">
          <Link href="/obras" aria-current={pedida === undefined ? 'page' : undefined}>
            Todas
          </Link>
          {categorias.map((categoria) => (
            <Link
              key={categoria.id}
              href={`/obras?categoria=${categoria.slug}`}
              aria-current={categoria.slug === pedida ? 'page' : undefined}
            >
              {categoria.nombre}
            </Link>
          ))}
        </nav>
      )}
      {obras.length > 0 ? (
        <div className={estilos.grilla}>
          <GrillaObras obras={obras} prioritarias={6} />
        </div>
      ) : (
        <div className={estilos.vacio}>
          <p>Todavía no hay obras acá.</p>
          {pedida !== undefined ? (
            <Link className={estilos.todas} href="/obras">
              Ver todas las obras
            </Link>
          ) : (
            <BotonConsulta />
          )}
        </div>
      )}
    </>
  )
}
