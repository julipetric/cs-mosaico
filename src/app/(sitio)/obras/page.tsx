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
import type { Obra } from '@/dominio/obra'
import { numeroWhatsapp } from '@/sitio'
import { FilaFiltros } from './FilaFiltros'
import {
  agruparPorCategoria,
  ambientesUtiles,
  idDeSeccion,
  leerAmbiente,
  rutaDeObras,
  textoResumen,
  textoSinAmbiente,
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

/** Preguntas de las piezas que invitan a encargar, una por sección, y cómo sigue el mensaje. */
const PREGUNTAS = [
  { pregunta: '¿Lo querés distinto?', pedido: 'quería algo distinto' },
  { pregunta: '¿Con otros colores?', pedido: 'quería algo con otros colores' },
  { pregunta: '¿En otro tamaño?', pedido: 'quería algo en otro tamaño' },
  { pregunta: '¿Es para regalar?', pedido: 'quería algo para regalar' },
  { pregunta: '¿Tenés otra idea?', pedido: 'tengo otra idea' },
]

/** Fotos que entran en el primer pantallazo de una computadora. */
const PRIORITARIAS = 5

/**
 * Lo que pide la dirección, `?categoria=<slug>&ambiente=<ambiente>`, según las obras que hay. Con un
 * parámetro repetido vale el primero.
 */
async function leerPedido(searchParams: Parametros) {
  const consulta = await searchParams
  const pedida = Array.isArray(consulta.categoria) ? consulta.categoria[0] : consulta.categoria
  const ambiente = leerAmbiente(consulta.ambiente)
  const [categorias, todas, delAmbiente] = await Promise.all([
    categoriasConObras(),
    obrasVisibles(),
    obrasVisibles(undefined, ambiente),
  ])
  const elegida = categorias.find((c) => c.slug === pedida)
  const deElegida = (obras: Obra[]) =>
    elegida ? obras.filter((o) => o.categoria.id === elegida.id) : obras
  // Una categoría sin obras para el ambiente las muestra todas, y el resumen lo dice.
  const aplicado = elegida && deElegida(delAmbiente).length === 0 ? undefined : ambiente
  return {
    /** Se pidió una categoría que no existe o quedó sin obras: se avisa y se muestran todas. */
    noExiste: Boolean(pedida) && !elegida,
    categorias,
    elegida,
    ambiente,
    /** El ambiente que efectivamente filtra la lista. */
    aplicado,
    delAmbiente,
    deLaCategoria: deElegida(todas),
    obras: deElegida(aplicado ? delAmbiente : todas),
    nombre: `${elegida?.nombre ?? 'Obras'}${aplicado ? ` para ${aplicado}` : ''}`,
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Parametros
}): Promise<Metadata> {
  const { elegida, nombre } = await leerPedido(searchParams)
  return {
    title: elegida ? `Obras: ${nombre}` : nombre,
    description: elegida
      ? `${elegida.nombre}: mosaicos hechos a mano por Ceci Schaller.`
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

/** La página se llama como lo que muestra: la categoría y el ambiente elegidos. */
async function Titulo({ searchParams }: { searchParams: Parametros }) {
  return <h1 id="titulo-obras">{(await leerPedido(searchParams)).nombre}</h1>
}

async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  const {
    noExiste,
    categorias,
    elegida,
    ambiente,
    aplicado,
    delAmbiente,
    deLaCategoria,
    obras,
  } = await leerPedido(searchParams)
  const grupos = agruparPorCategoria(categorias, delAmbiente, elegida)
  const visibles = elegida ? [{ categoria: elegida, obras }] : grupos

  // El filtro activo se ofrece siempre, para poder quitarlo aunque no sirva con esta categoría.
  const utiles = ambientesUtiles(deLaCategoria)
  const ambientes =
    aplicado === undefined || utiles.includes(aplicado) ? utiles : [...utiles, aplicado]
  const cuantasSinConfirmar = deLaCategoria.filter((o) => o.ambiente === null).length
  const sinConfirmar = aplicado && textoSinConfirmar(cuantasSinConfirmar)
  const sinAmbiente = ambiente && !aplicado && textoSinAmbiente(cuantasSinConfirmar > 0, ambiente)

  const filtros = [
    {
      nombre: 'Todas',
      cantidad: delAmbiente.length,
      href: rutaDeObras(undefined, ambiente),
      elegido: !elegida,
    },
    ...categorias.map((categoria) => {
      const cantidad = delAmbiente.filter((o) => o.categoria.id === categoria.id).length
      return {
        slug: categoria.slug,
        nombre: categoria.nombre,
        // Sin obras para el ambiente sigue a la vista, sin cantidad: ahí se ven las de cualquiera.
        cantidad: cantidad > 0 ? cantidad : undefined,
        href: rutaDeObras(categoria.slug, ambiente),
        elegido: categoria.id === elegida?.id,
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
    const { pregunta, pedido } = PREGUNTAS[i % PREGUNTAS.length]
    return (
      <PiezaCierre
        href={enlaceConsulta({
          numero,
          interes: { categoria: visibles[i].categoria.nombre, pedido },
        })}
        texto={`${pregunta} Contame`}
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

        {noExiste && (
          <p className={estilos.aviso} role="status">
            No encontré esa categoría. Acá están todas las obras.
          </p>
        )}

        <div className={estilos.resumen}>
          <p>
            <span role="status">
              {obras.length > 0 && textoResumen(obras, { categoria: elegida?.nombre, ambiente: aplicado })}
              {obras.length > 0 && sinConfirmar && ` ${sinConfirmar}`}
              {sinAmbiente && ` ${sinAmbiente}`}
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
                      aria-current={valor === aplicado ? 'true' : undefined}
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
              {ambiente
                ? cuantasSinConfirmar > 0
                  ? `Todavía no confirmé qué obras pueden ir en ${ambiente}.`
                  : `Todavía no hay obras para ${ambiente}.`
                : 'Todavía no hay obras acá.'}
            </p>
            <div className={estilos.salidas}>
              <BotonConsulta />
              {ambiente !== undefined && (
                <Link className={estilos.todas} href="/obras">
                  Ver todas las obras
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
