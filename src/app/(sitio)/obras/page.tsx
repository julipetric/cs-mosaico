import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense, type CSSProperties } from 'react'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { GrillaObras } from '@/componentes/GrillaObras'
import { IconoCanal } from '@/componentes/IconoCanal'
import { Invitacion } from '@/componentes/Invitacion'
import { Flecha, PiezaCierre } from '@/componentes/PiezaCierre'
import { vidrioDe } from '@/componentes/vidrios'
import { categoriasConObras, obrasVisibles } from '@/db/publico'
import { canalConsulta, enlaceConsulta } from '@/dominio/contacto'
import { numeroWhatsapp } from '@/sitio'
import { FilaFiltros } from './FilaFiltros'
import {
  agruparPorCategoria,
  ambientesUtiles,
  idDeSeccion,
  leerAmbiente,
  rutaDeObras,
  textoResumen,
  textoSinConfirmar,
  type FiltroAmbiente,
} from './filtros'
import estilos from './obras.module.css'

type Parametros = Promise<{ categoria?: string | string[]; ambiente?: string | string[] }>

const NOMBRE_AMBIENTE: Record<FiltroAmbiente, string> = {
  exterior: 'Exterior',
  interior: 'Interior',
}

/** El amarillo del sitio es el de escribirle a Ceci. */
const VIDRIO_CONSULTA = {
  '--vidrio': 'var(--sol)',
  '--sobre-vidrio': 'var(--pizarra)',
} as CSSProperties

/** Preguntas de las piezas que invitan a encargar, una por sección. */
const PREGUNTAS = [
  '¿Lo querés distinto?',
  '¿Con otros colores?',
  '¿En otro tamaño?',
  '¿Es para regalar?',
  '¿Tenés otra idea?',
]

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
  // Lo que depende de la consulta de la dirección se resuelve al pedir la página.
  return (
    <>
      <header className={estilos.portada}>
        <Suspense fallback={<h1>Obras</h1>}>
          <Titulo searchParams={searchParams} />
        </Suspense>
      </header>
      <Suspense fallback={<div className={estilos.reserva} aria-hidden="true" />}>
        <Catalogo searchParams={searchParams} />
      </Suspense>
    </>
  )
}

/** Con una categoría elegida, la página se llama como ella. */
async function Titulo({ searchParams }: { searchParams: Parametros }) {
  const pedida = await categoriaPedida(searchParams)
  const categoria = pedida && (await categoriasConObras()).find((c) => c.slug === pedida)
  return <h1 id="titulo-obras">{categoria ? categoria.nombre : 'Obras'}</h1>
}

async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  const pedida = await categoriaPedida(searchParams)
  const ambiente = leerAmbiente((await searchParams).ambiente)
  const categorias = await categoriasConObras()
  const elegida = categorias.find((c) => c.slug === pedida)
  const [delAmbiente, todas] = await Promise.all([
    obrasVisibles(undefined, ambiente),
    obrasVisibles(),
  ])
  const deLaCategoria = elegida ? todas.filter((o) => o.categoria.id === elegida.id) : todas
  const grupos = agruparPorCategoria(categorias, delAmbiente, elegida)
  // Con una categoría que no existe o quedó sin obras se avisa y se muestran todas.
  const visibles = elegida ? grupos.filter((g) => g.categoria.id === elegida.id) : grupos
  const obras = visibles.flatMap((g) => g.obras)

  // El filtro activo se ofrece siempre, para poder quitarlo aunque no sirva con esta categoría.
  const utiles = ambientesUtiles(deLaCategoria)
  const ambientes =
    ambiente === undefined || utiles.includes(ambiente) ? utiles : [...utiles, ambiente]
  const sinConfirmar =
    ambiente && textoSinConfirmar(deLaCategoria.filter((o) => o.ambiente === null).length)

  const filtros = [
    {
      nombre: 'Todas',
      cantidad: delAmbiente.length,
      href: rutaDeObras(undefined, ambiente),
      elegido: !elegida,
    },
    ...categorias.map((categoria) => {
      const cantidad = delAmbiente.filter((o) => o.categoria.id === categoria.id).length
      // Una categoría sin obras para el ambiente sigue a la vista y lleva a todas las suyas.
      const fuera = cantidad === 0 && categoria.id !== elegida?.id
      return {
        slug: categoria.slug,
        nombre: categoria.nombre,
        cantidad: fuera ? todas.filter((o) => o.categoria.id === categoria.id).length : cantidad,
        href: rutaDeObras(categoria.slug, fuera ? undefined : ambiente),
        elegido: categoria.id === elegida?.id,
        fuera,
        vidrio: vidrioDe(categoria, categorias),
      }
    }),
  ]

  const numero = numeroWhatsapp()
  const canal = canalConsulta(numero)
  /**
   * Qué completa cada sección. Con todas a la vista, la invitación a pedir algo distinto, para no
   * tener que llegar al final de la página; en la última, que ya la tiene debajo, la vuelta al
   * principio. Con una categoría elegida, la que sigue entre las que tienen obras para mostrar.
   */
  const cierreDe = (i: number) => {
    if (elegida) {
      const lugar = grupos.findIndex((g) => g.categoria.id === elegida.id)
      const siguiente = grupos[(lugar + 1) % grupos.length].categoria
      if (siguiente.id === elegida.id) return undefined
      return (
        <PiezaCierre
          href={rutaDeObras(siguiente.slug, ambiente)}
          texto={`Seguir con ${siguiente.nombre.toLowerCase()}`}
          vidrio={vidrioDe(siguiente, categorias)}
        />
      )
    }
    if (i === visibles.length - 1) {
      return <PiezaCierre href="#contenido" texto="Volver arriba" icono={<Flecha arriba />} />
    }
    return (
      <PiezaCierre
        href={enlaceConsulta({ numero, encargo: true })}
        texto={`${PREGUNTAS[i % PREGUNTAS.length]} Contame`}
        detalle={`Por ${canal}`}
        vidrio={VIDRIO_CONSULTA}
        icono={<IconoCanal canal={canal} />}
      />
    )
  }

  return (
    <>
      <div className={estilos.pagina}>
        {categorias.length > 0 && (
          <FilaFiltros filtros={filtros} direccion={rutaDeObras(elegida?.slug, ambiente)} />
        )}

        {pedida !== undefined && !elegida && (
          <p className={estilos.aviso} role="status">
            No encontré esa categoría. Acá están todas las obras.
          </p>
        )}

        <div className={estilos.resumen}>
          <p>
            <span role="status">
              {obras.length > 0 && textoResumen(obras, { categoria: elegida?.nombre, ambiente })}
              {obras.length > 0 && sinConfirmar && ` ${sinConfirmar}`}
            </span>
            {obras.length > 0 && sinConfirmar && (
              <>
                {' '}
                <Link className={estilos.enLinea} href={rutaDeObras(elegida?.slug)}>
                  {elegida
                    ? `Ver ${deLaCategoria.length} ${elegida.nombre.toLowerCase()}`
                    : 'Ver todas las obras'}
                </Link>
              </>
            )}
          </p>
          {ambientes.length > 0 && (
            <nav className={estilos.ambientes} aria-label="Ambiente">
              <span aria-hidden="true">Ambiente</span>
              <ul>
                {[undefined, ...ambientes].map((valor) => (
                  <li key={valor ?? 'todos'}>
                    <Link
                      className={estilos.ambiente}
                      href={rutaDeObras(elegida?.slug, valor)}
                      aria-current={valor === ambiente ? 'true' : undefined}
                    >
                      {valor ? NOMBRE_AMBIENTE[valor] : 'Cualquiera'}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        {visibles
          .filter((g) => g.obras.length > 0)
          .map(({ categoria, obras }, i) => {
            const tieneDetalles = categoria.medidas || categoria.tiempoEncargo
            return (
              <section
                key={categoria.id}
                id={idDeSeccion(categoria)}
                className={estilos.grupo}
                data-grupo={categoria.slug}
                aria-labelledby={elegida ? 'titulo-obras' : `grupo-${categoria.slug}`}
              >
                {(!elegida || categoria.descripcion || tieneDetalles) && (
                  <header className={estilos.presentacion}>
                    {!elegida && (
                      <h2 id={`grupo-${categoria.slug}`} style={vidrioDe(categoria, categorias)}>
                        {categoria.nombre}
                      </h2>
                    )}
                    <div className={estilos.sobreCategoria}>
                      {categoria.descripcion && (
                        <p className={estilos.descripcion}>{categoria.descripcion}</p>
                      )}
                      {tieneDetalles && (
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
                    </div>
                  </header>
                )}
                <GrillaObras
                  obras={obras}
                  prioritarias={i === 0 ? PRIORITARIAS : 0}
                  cierre={cierreDe(i)}
                  nivel={elegida ? 2 : 3}
                />
              </section>
            )
          })}

        {obras.length === 0 && (
          <div className={estilos.vacio}>
            <p role="status">
              {ambiente && elegida
                ? sinConfirmar
                  ? `Todavía no confirmé qué ${elegida.nombre.toLowerCase()} pueden ir en ${ambiente}.`
                  : `Todavía no hay ${elegida.nombre.toLowerCase()} para ${ambiente}.`
                : 'Todavía no hay obras acá.'}
            </p>
            <div className={estilos.salidas}>
              <BotonConsulta />
              {ambiente !== undefined && (
                <Link className={estilos.todas} href={rutaDeObras(elegida?.slug)}>
                  {elegida
                    ? `Ver ${elegida.nombre.toLowerCase()} para cualquier ambiente`
                    : 'Ver todas las obras'}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Sin resultados, el aviso de la lista ya invita a escribir. */}
      {obras.length > 0 && <Invitacion />}
    </>
  )
}
