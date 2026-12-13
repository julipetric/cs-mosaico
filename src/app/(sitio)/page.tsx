import Link from 'next/link'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { FotoSitio } from '@/componentes/FotoSitio'
import { Guarda } from '@/componentes/Guarda'
import { GrillaObras } from '@/componentes/GrillaObras'
import { categoriasConObras, obrasDestacadas } from '@/db/publico'
import estilos from './inicio.module.css'

export default async function Inicio() {
  const [obras, categorias] = await Promise.all([obrasDestacadas(), categoriasConObras()])
  const hayObras = obras.length > 0 || categorias.length > 0

  return (
    <>
      <section className={estilos.portada} aria-labelledby="titulo-portada">
        <div className={estilos.marco}>
          <div className={estilos.paloma}>
            <FotoSitio
              nombre="paloma"
              ancho={1800}
              alto={1800}
              alt="Mosaico circular de una paloma blanca con una rama de olivo, sobre teselas turquesa, azules y verdes"
              tamanos="(min-width: 55em) 70vw, 100vw"
              prioridad
            />
          </div>
          <div className={estilos.textoPortada}>
            <h1 id="titulo-portada">Mosaico, pieza por pieza</h1>
            <p>
              Piezas que capturan la esencia de tus emociones y la transforman en una obra
              atemporal.
            </p>
            <BotonConsulta />
          </div>
        </div>
      </section>

      <Guarda animada />

      <section id="ceci" className={estilos.ceci} aria-labelledby="titulo-ceci">
        <FotoSitio
          className={estilos.fotoCeci}
          nombre="ceci"
          ancho={1800}
          alto={1800}
          alt="Ceci Schaller sonríe delante de su mural de mosaico de flores rosas"
          tamanos="(min-width: 48em) 54vw, 100vw"
        />
        <div className={estilos.textoCampo}>
          <h2 id="titulo-ceci">Soy Ceci</h2>
          <p>
            Hago mosaicos a mano. Podés elegir una obra ya terminada o contarme una idea y la
            hacemos juntos.
          </p>
        </div>
      </section>

      <section className={estilos.obras} aria-labelledby="titulo-obras">
        <h2 id="titulo-obras">Obras destacadas</h2>
        {hayObras ? (
          <>
            <nav className={estilos.categorias} aria-label="Categorías">
              {categorias.map((categoria) => (
                <Link key={categoria.id} href={`/obras?categoria=${categoria.slug}`}>
                  {categoria.nombre}
                </Link>
              ))}
            </nav>
            {obras.length > 0 && (
              <div className={estilos.grilla}>
                <GrillaObras obras={obras} prioritarias={0} />
              </div>
            )}
            <Link className={estilos.verTodas} href="/obras">
              Ver todas las obras
            </Link>
          </>
        ) : (
          <div className={estilos.invitacion}>
            <p>
              Estoy preparando las primeras obras de la página. Mientras tanto, escribime y vemos
              qué te gustaría.
            </p>
            <BotonConsulta />
          </div>
        )}
      </section>

      <section id="encargos" className={estilos.encargos} aria-labelledby="titulo-encargos">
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
        <FotoSitio
          className={estilos.fotoEncargos}
          nombre="encargos"
          ancho={1800}
          alto={1110}
          alt="Mosaico por encargo: la Virgen con el Niño, con aureolas doradas, entre ramas de flores rosadas"
          tamanos="(min-width: 48em) 50vw, 100vw"
        />
      </section>
    </>
  )
}
