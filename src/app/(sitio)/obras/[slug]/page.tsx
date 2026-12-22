import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { Estado } from '@/componentes/Estado'
import { GaleriaObra } from '@/componentes/GaleriaObra'
import { GrillaObras } from '@/componentes/GrillaObras'
import { Invitacion } from '@/componentes/Invitacion'
import { PiezaVerTodas } from '@/componentes/PiezaVerTodas'
import { obraPorSlug, obrasParecidas, obrasVisibles } from '@/db/publico'
import { notaConsulta } from '@/dominio/contacto'
import { medidasDe, textoAmbiente, textoPrecio, tiempoEncargoDe } from '@/dominio/obra'
import { metadataObra } from '@/seo'
import { numeroWhatsapp } from '@/sitio'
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
  const rutaCategoria = `/obras?categoria=${obra.categoria.slug}`
  // La columna de la foto toma el ancho de la más ancha, así los datos quedan a su lado.
  const proporcion = Math.max(...obra.fotos.map((f) => f.ancho / f.alto), 0.75)

  return (
    <>
      <article className={estilos.ficha}>
        <nav className={estilos.migas} aria-label="Estás en">
          <Link href="/obras">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M20 12H5m6-6-6 6 6 6" />
            </svg>
            Obras
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={rutaCategoria}>{obra.categoria.nombre}</Link>
        </nav>

        <div
          className={obra.fotos.length > 1 ? `${estilos.cuerpo} ${estilos.varias}` : estilos.cuerpo}
          style={{ '--proporcion': proporcion.toFixed(3) } as CSSProperties}
        >
          <GaleriaObra fotos={obra.fotos} obra={obra} />

          <div className={estilos.datos}>
            <h1>{obra.titulo}</h1>

            <div className={estilos.oferta}>
              <p className={estilos.estado}>
                <Estado obra={obra} />
              </p>
              {precio && (
                <p className={obra.precio === null ? estilos.sinPrecio : estilos.precio}>
                  {precio}
                </p>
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
                    <dt>Dónde va</dt>
                    <dd>{ambiente}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className={estilos.accion}>
              <BotonConsulta obra={obra} className={estilos.boton} />
            </div>
            <p className={estilos.nota}>{notaConsulta(numeroWhatsapp())}</p>
          </div>
        </div>

        {parecidas.length > 0 && (
          <section className={estilos.parecidas} aria-labelledby="titulo-parecidas">
            <h2 id="titulo-parecidas">Más de {obra.categoria.nombre}</h2>
            <GrillaObras
              obras={parecidas}
              cierre={<PiezaVerTodas href={rutaCategoria} texto="Ver todas" />}
            />
          </section>
        )}
      </article>
      <Invitacion />
    </>
  )
}
