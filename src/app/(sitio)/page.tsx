import Link from 'next/link'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { FotoSitio } from '@/componentes/FotoSitio'
import { Guarda } from '@/componentes/Guarda'
import { GrillaObras } from '@/componentes/GrillaObras'
import { MosaicoCategorias } from '@/componentes/MosaicoCategorias'
import { Paloma } from '@/componentes/Paloma'
import { PiezaVerTodas } from '@/componentes/PiezaVerTodas'
import { categoriasConObras, obrasDestacadas, obrasVisibles } from '@/db/publico'
import { portadasDeCategorias } from '@/dominio/portadas'
import { URL_INSTAGRAM } from '@/sitio'
import estilos from './inicio.module.css'

export default async function Inicio() {
  const [destacadas, categorias, visibles] = await Promise.all([
    obrasDestacadas(),
    categoriasConObras(),
    obrasVisibles(),
  ])
  const portadas = portadasDeCategorias(categorias, visibles, destacadas)

  return (
    <>
      <section className={estilos.portada} aria-labelledby="titulo-portada" data-portada="">
        <div className={estilos.marco}>
          <Paloma className={estilos.paloma} />
          <div className={estilos.textoPortada}>
            <h1 id="titulo-portada">
              <span className={estilos.linea}>Mosaico,</span>{' '}
              <span className={estilos.linea}>pieza por pieza</span>
            </h1>
            <p>
              Piezas que capturan la esencia de tus emociones y la transforman en una obra
              atemporal.
            </p>
            <div className={estilos.acciones}>
              <BotonConsulta />
              {visibles.length > 0 && (
                <Link className={estilos.enlace} href="/obras">
                  Ver las obras
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <Guarda />

      {portadas.length > 0 ? (
        <>
          <section className={estilos.categorias} aria-labelledby="titulo-categorias">
            <h2 id="titulo-categorias">¿Qué estás buscando?</h2>
            <MosaicoCategorias portadas={portadas} />
          </section>

          {destacadas.length > 0 && (
            <section className={estilos.destacadas} aria-labelledby="titulo-destacadas">
              <h2 id="titulo-destacadas">Obras destacadas</h2>
              <GrillaObras
                obras={destacadas}
                cierre={<PiezaVerTodas href="/obras" texto="Ver todas las obras" />}
              />
            </section>
          )}
        </>
      ) : (
        <section className={estilos.sinObras} aria-labelledby="titulo-sin-obras">
          <h2 id="titulo-sin-obras">Las primeras obras están en camino</h2>
          <p>
            Estoy preparando las primeras obras de la página. Mientras tanto, escribime y vemos qué
            te gustaría.
          </p>
          <BotonConsulta />
        </section>
      )}

      <section id="ceci" className={`${estilos.campo} ${estilos.ceci}`} aria-labelledby="titulo-ceci">
        <div className={estilos.fotoCampo}>
          <FotoSitio
            className={estilos.fotoCeci}
            nombre="ceci"
            ancho={1800}
            alto={1800}
            alt="Ceci Schaller sonríe delante de su mural de mosaico de flores rosas"
            tamanos="(min-width: 48em) 58vw, 100vw"
          />
        </div>
        <div className={estilos.textoCampo}>
          <h2 id="titulo-ceci">Soy Ceci</h2>
          <p>
            Hago mosaicos a mano. Podés elegir una obra ya terminada o contarme una idea y la
            hacemos juntos.
          </p>
          <a className={estilos.enlace} href={URL_INSTAGRAM}>
            Seguime en Instagram
          </a>
        </div>
      </section>

      <section
        id="encargos"
        className={`${estilos.campo} ${estilos.encargos}`}
        aria-labelledby="titulo-encargos"
      >
        <div className={estilos.textoCampo}>
          <h2 id="titulo-encargos">
            <span className={estilos.linea}>¿Tenés una idea?</span>{' '}
            <span className={estilos.linea}>La hacemos mosaico</span>
          </h2>
          <p>
            Contame qué te gustaría, para qué lugar y de qué tamaño. Si tenés una foto o un dibujo,
            mandámelo también.
          </p>
          <BotonConsulta encargo variante="pizarra" />
        </div>
        <div className={estilos.fotoCampo}>
          <FotoSitio
            className={estilos.fotoEncargos}
            nombre="encargos"
            ancho={1800}
            alto={1110}
            alt="Mosaico por encargo: la Virgen con el Niño, con aureolas doradas, entre ramas de flores rosadas"
            tamanos="(min-width: 48em) 54vw, 100vw"
          />
        </div>
      </section>
    </>
  )
}
