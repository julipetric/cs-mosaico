import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { GaleriaObra } from '@/componentes/GaleriaObra'
import { GrillaObras } from '@/componentes/GrillaObras'
import { obraPorSlug, obrasParecidas, obrasVisibles } from '@/db/publico'
import {
  etiquetaEstado,
  medidasDe,
  textoAmbiente,
  textoPrecio,
  tiempoEncargoDe,
} from '@/dominio/obra'
import { metadataObra } from '@/seo'
import estilos from './ficha.module.css'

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

  const parecidas = await obrasParecidas(obra)
  const precio = textoPrecio(obra)
  const medidas = medidasDe(obra)
  const tiempoEncargo = tiempoEncargoDe(obra)
  const ambiente = textoAmbiente(obra.ambiente)

  return (
    <article className={estilos.ficha}>
      <Link className={estilos.volver} href="/obras">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M20 12H5m6-6-6 6 6 6" />
        </svg>
        Todas las obras
      </Link>

      <div className={estilos.cuerpo}>
        <GaleriaObra fotos={obra.fotos} obra={obra} />

        <div className={estilos.datos}>
          <h1>{obra.titulo}</h1>
          <Link className={estilos.categoria} href={`/obras?categoria=${obra.categoria.slug}`}>
            {obra.categoria.nombre}
          </Link>

          <div className={estilos.oferta}>
            <p className={estilos.estado}>{etiquetaEstado(obra)}</p>
            {precio && <p className={estilos.precio}>{precio}</p>}
          </div>

          {(medidas || tiempoEncargo || ambiente) && (
            <div className={estilos.detalles}>
              {medidas && (
                <p>
                  <span>Medidas</span> {medidas}
                </p>
              )}
              {tiempoEncargo && (
                <p>
                  <span>Tiempo de encargo</span> {tiempoEncargo}
                </p>
              )}
              {ambiente && <p>{ambiente}</p>}
            </div>
          )}
          {obra.descripcion && <p className={estilos.descripcion}>{obra.descripcion}</p>}

          <BotonConsulta obra={obra} className={estilos.boton} />
        </div>
      </div>

      {parecidas.length > 0 && (
        <section className={estilos.parecidas} aria-labelledby="titulo-parecidas">
          <h2 id="titulo-parecidas">Otras obras de {obra.categoria.nombre}</h2>
          <GrillaObras obras={parecidas} />
        </section>
      )}
    </article>
  )
}
