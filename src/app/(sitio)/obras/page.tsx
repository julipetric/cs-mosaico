import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { GrillaObras } from '@/componentes/GrillaObras'
import { Invitacion } from '@/componentes/Invitacion'
import { categoriasConObras, obrasVisibles } from '@/db/publico'
import {
  agruparPorCategoria,
  ambientesUtiles,
  leerAmbiente,
  rutaDeObras,
  textoCantidad,
  type FiltroAmbiente,
} from './filtros'
import estilos from './obras.module.css'

type Parametros = Promise<{ categoria?: string | string[]; ambiente?: string | string[] }>

const NOMBRE_AMBIENTE: Record<FiltroAmbiente, string> = {
  exterior: 'Para exterior',
  interior: 'Para interior',
}

/** Fotos que entran en el primer pantallazo de una computadora. */
const PRIORITARIAS = 5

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
    <>
      <div className={estilos.pagina}>
        <h1>Obras</h1>
        {/* Los filtros dependen de la consulta de la dirección: se resuelven al pedir la página. */}
        <Suspense fallback={<div className={estilos.reserva} aria-hidden="true" />}>
          <Catalogo searchParams={searchParams} />
        </Suspense>
      </div>
      <Invitacion />
    </>
  )
}

async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  const pedida = await categoriaPedida(searchParams)
  const ambiente = leerAmbiente((await searchParams).ambiente)
  const [categorias, delAmbiente, deLaCategoria] = await Promise.all([
    categoriasConObras(),
    obrasVisibles(undefined, ambiente),
    obrasVisibles(pedida),
  ])
  // Una categoría que no existe o no tiene obras visibles se comporta como una vacía.
  const elegida = categorias.find((c) => c.slug === pedida)
  const grupos = agruparPorCategoria(categorias, delAmbiente)
  const visibles =
    pedida === undefined ? grupos : grupos.filter((g) => g.categoria.id === elegida?.id)
  const cantidad = visibles.reduce((suma, g) => suma + g.obras.length, 0)

  // El filtro activo se ofrece siempre, para poder quitarlo aunque no sirva con esta categoría.
  const utiles = ambientesUtiles(deLaCategoria)
  const ambientes =
    ambiente === undefined || utiles.includes(ambiente) ? utiles : [...utiles, ambiente]

  return (
    <>
      {categorias.length > 0 && (
        <nav className={estilos.barra} aria-label="Categorías">
          <ul className={estilos.fila}>
            <li>
              <Link
                className={estilos.filtro}
                href={rutaDeObras(undefined, ambiente)}
                aria-current={pedida === undefined ? 'true' : undefined}
              >
                Todas <span className={estilos.cuenta}>{delAmbiente.length}</span>
              </Link>
            </li>
            {grupos.map(({ categoria, obras }) => (
              <li key={categoria.id}>
                <Link
                  className={estilos.filtro}
                  href={rutaDeObras(categoria.slug, ambiente)}
                  aria-current={categoria.slug === pedida ? 'true' : undefined}
                >
                  {categoria.nombre} <span className={estilos.cuenta}>{obras.length}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className={estilos.resumen}>
        <p role="status">{textoCantidad(cantidad)}</p>
        {ambientes.length > 0 && (
          <nav aria-label="Ambiente">
            <ul className={estilos.ambientes}>
              {ambientes.map((valor) => (
                <li key={valor}>
                  {/* Tocar el ambiente elegido lo quita. */}
                  <Link
                    className={estilos.ambiente}
                    href={rutaDeObras(pedida, valor === ambiente ? undefined : valor)}
                    aria-current={valor === ambiente ? 'true' : undefined}
                  >
                    {NOMBRE_AMBIENTE[valor]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {visibles.map(({ categoria, obras }, i) => (
        <section
          key={categoria.id}
          className={estilos.grupo}
          aria-labelledby={`grupo-${categoria.slug}`}
        >
          <header className={estilos.presentacion}>
            <h2 id={`grupo-${categoria.slug}`}>{categoria.nombre}</h2>
            {categoria.descripcion && (
              <p className={estilos.descripcion}>{categoria.descripcion}</p>
            )}
            {(categoria.medidas || categoria.tiempoEncargo) && (
              <dl className={estilos.detalles}>
                {categoria.medidas && (
                  <div>
                    <dt>Medidas</dt>
                    <dd>{categoria.medidas}</dd>
                  </div>
                )}
                {categoria.tiempoEncargo && (
                  <div>
                    <dt>Tiempo de encargo</dt>
                    <dd>{categoria.tiempoEncargo}</dd>
                  </div>
                )}
              </dl>
            )}
          </header>
          <GrillaObras obras={obras} prioritarias={i === 0 ? PRIORITARIAS : 0} />
        </section>
      ))}

      {cantidad === 0 && (
        <div className={estilos.vacio}>
          <p>
            {ambiente && elegida
              ? `Todavía no hay ${elegida.nombre.toLowerCase()} para ${ambiente}.`
              : 'Todavía no hay obras acá.'}
          </p>
          <div className={estilos.salidas}>
            <BotonConsulta />
            {(pedida !== undefined || ambiente !== undefined) && (
              <Link
                className={estilos.todas}
                href={ambiente && elegida ? rutaDeObras(elegida.slug) : '/obras'}
              >
                {ambiente && elegida
                  ? `Ver ${elegida.nombre.toLowerCase()} para cualquier ambiente`
                  : 'Ver todas las obras'}
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  )
}
