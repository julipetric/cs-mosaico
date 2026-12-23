import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { Estado } from '@/componentes/Estado'
import { GaleriaObra } from '@/componentes/GaleriaObra'
import { GrillaObras } from '@/componentes/GrillaObras'
import { Invitacion } from '@/componentes/Invitacion'
import { PiezaCierre } from '@/componentes/PiezaCierre'
import { vidrioDe } from '@/componentes/vidrios'
import { categoriasConObras, obraPorSlug, obrasParecidas, obrasVisibles } from '@/db/publico'
import { notaConsulta } from '@/dominio/contacto'
import {
  medidasDe,
  textoAmbiente,
  textoDatosPendientes,
  textoPrecio,
  tiempoEncargoDe,
} from '@/dominio/obra'
import { metadataObra } from '@/seo'
import { numeroWhatsapp } from '@/sitio'
import { idDeSeccion } from '../filtros'
import estilos from './ficha.module.css'
import { LETRAS_POR_RENGLON, renglonesDe } from './renglones'
import { VolverAObras } from './VolverAObras'

/**
 * Se prerenderizan las obras visibles al construir; una obra nueva se resuelve al pedirla y
 * una oculta o inexistente responde 404. Cache Components exige al menos un parámetro: sin
 * obras se prerenderiza un enlace que no existe.
 */
export async function generateStaticParams() {
  const obras = await obrasVisibles()
  return obras.length > 0 ? obras.map((o) => ({ slug: o.slug })) : [{ slug: 'sin-obras' }]
}

export async function generateMetadata({
  params,
}: PageProps<'/obras/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const obra = await obraPorSlug(slug)
  return obra ? metadataObra(obra) : { title: 'No encontré esa obra' }
}

export default async function Ficha({ params }: PageProps<'/obras/[slug]'>) {
  const { slug } = await params
  const obra = await obraPorSlug(slug)
  if (!obra) notFound()

  const [parecidas, categorias] = await Promise.all([obrasParecidas(obra), categoriasConObras()])
  const precio = textoPrecio(obra)
  const medidas = medidasDe(obra)
  const tiempoEncargo = tiempoEncargoDe(obra)
  const ambiente = textoAmbiente(obra.ambiente)
  const pendientes = textoDatosPendientes(obra)
  const rutaCategoria = `/obras?categoria=${obra.categoria.slug}`
  // La columna de la foto toma el ancho de la más ancha, así los datos quedan a su lado.
  const proporcion = Math.max(...obra.fotos.map((f) => f.ancho / f.alto), 0.5)
  const primera = obra.fotos[0] ? obra.fotos[0].ancho / obra.fotos[0].alto : 1
  const vertical = primera <= 1
  const varias = obra.fotos.length > 1
  const clases = [
    estilos.cuerpo,
    vertical && estilos.vertical,
    varias && (vertical ? estilos.conRiel : estilos.conFila),
  ]

  return (
    <>
      <article className={estilos.ficha}>
        <nav className={estilos.migas} aria-label="Estás en">
          <VolverAObras seccion={idDeSeccion(obra.categoria)} />
          <span aria-hidden="true">/</span>
          <Link
            className={estilos.categoria}
            style={vidrioDe(obra.categoria, categorias)}
            href={rutaCategoria}
          >
            {obra.categoria.nombre}
          </Link>
        </nav>

        <div
          className={clases.filter(Boolean).join(' ')}
          style={
            {
              '--proporcion': proporcion.toFixed(3),
              '--primera': primera.toFixed(3),
              '--renglones': renglonesDe(obra.titulo, LETRAS_POR_RENGLON.normal),
              '--renglones-bajo': renglonesDe(obra.titulo, LETRAS_POR_RENGLON.bajo),
            } as CSSProperties
          }
        >
          <GaleriaObra fotos={obra.fotos} obra={obra} enColumna={varias && vertical} />

          <div className={estilos.datos}>
            <h1>{obra.titulo}</h1>

            <div className={estilos.oferta}>
              <p className={estilos.estado}>
                <Estado obra={obra} />
              </p>
              {precio && (
                <p className={obra.precio === null ? undefined : estilos.precio}>{precio}</p>
              )}
            </div>

            {obra.descripcion && <p className={estilos.descripcion}>{obra.descripcion}</p>}

            {(medidas || tiempoEncargo || ambiente) && (
              <dl className={estilos.detalles}>
                {medidas && (
                  <div>
                    <dt>Medidas</dt>
                    <dd>{medidas}</dd>
                  </div>
                )}
                {tiempoEncargo && (
                  <div>
                    <dt>Tiempo de encargo</dt>
                    <dd>{tiempoEncargo}</dd>
                  </div>
                )}
                {ambiente && (
                  <div>
                    <dt>Ambiente</dt>
                    <dd>{ambiente}</dd>
                  </div>
                )}
              </dl>
            )}

            {pendientes && <p className={estilos.pendientes}>{pendientes}</p>}

            <div className={estilos.accion}>
              <BotonConsulta obra={obra} className={estilos.boton} />
            </div>
            <p className={estilos.nota}>{notaConsulta(numeroWhatsapp())}</p>
          </div>
        </div>

        {parecidas.length > 0 && (
          <section className={estilos.parecidas} aria-labelledby="titulo-parecidas">
            <h2 id="titulo-parecidas">Más {obra.categoria.nombre.toLowerCase()}</h2>
            <GrillaObras
              obras={parecidas}
              cierre={<PiezaCierre href={rutaCategoria} texto={`Ver ${obra.categoria.nombre.toLowerCase()}`} />}
            />
          </section>
        )}
      </article>
      <Invitacion />
    </>
  )
}
