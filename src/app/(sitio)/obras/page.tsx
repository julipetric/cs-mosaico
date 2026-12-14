import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { GrillaObras } from '@/componentes/GrillaObras'
import { categoriasConObras, obrasVisibles } from '@/db/publico'
import { leerAmbiente, rutaDeObras, type FiltroAmbiente } from './filtros'
import estilos from './obras.module.css'

type Parametros = Promise<{ categoria?: string | string[]; ambiente?: string | string[] }>

const AMBIENTES: { valor: FiltroAmbiente | undefined; nombre: string }[] = [
  { valor: undefined, nombre: 'Todos los ambientes' },
  { valor: 'exterior', nombre: 'Exterior' },
  { valor: 'interior', nombre: 'Interior' },
]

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
      : 'Todos los mosaicos de Ceci Schaller: guardianes, lajas, vírgenes, tutores y más.',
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
  const ambiente = leerAmbiente((await searchParams).ambiente)
  const categorias = await categoriasConObras()
  // Una categoría que no existe o no tiene obras visibles se comporta como una vacía.
  const elegida = categorias.find((c) => c.slug === pedida)
  const obras =
    pedida === undefined || elegida !== undefined ? await obrasVisibles(pedida, ambiente) : []

  return (
    <>
      {categorias.length > 0 && (
        <>
          <nav className={estilos.filtros} aria-label="Categorías">
            <Link
              href={rutaDeObras(undefined, ambiente)}
              aria-current={pedida === undefined ? 'page' : undefined}
            >
              Todas
            </Link>
            {categorias.map((categoria) => (
              <Link
                key={categoria.id}
                href={rutaDeObras(categoria.slug, ambiente)}
                aria-current={categoria.slug === pedida ? 'page' : undefined}
              >
                {categoria.nombre}
              </Link>
            ))}
          </nav>
          <nav className={`${estilos.filtros} ${estilos.ambientes}`} aria-label="Ambiente">
            {AMBIENTES.map(({ valor, nombre }) => (
              <Link
                key={nombre}
                href={rutaDeObras(pedida, valor)}
                aria-current={valor === ambiente ? 'page' : undefined}
              >
                {nombre}
              </Link>
            ))}
          </nav>
        </>
      )}
      {elegida?.descripcion && <p className={estilos.descripcion}>{elegida.descripcion}</p>}
      {obras.length > 0 ? (
        <div className={estilos.grilla}>
          <GrillaObras obras={obras} prioritarias={6} />
        </div>
      ) : (
        <div className={estilos.vacio}>
          <p>Todavía no hay obras acá.</p>
          {pedida !== undefined || ambiente !== undefined ? (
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
