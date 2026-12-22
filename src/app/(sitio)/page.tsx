import { BotonConsulta } from '@/componentes/BotonConsulta'
import { EnlaceBoton } from '@/componentes/EnlaceBoton'
import { FotoSitio } from '@/componentes/FotoSitio'
import { Guarda } from '@/componentes/Guarda'
import { GrillaObras } from '@/componentes/GrillaObras'
import { MosaicoCategorias } from '@/componentes/MosaicoCategorias'
import { Paloma } from '@/componentes/Paloma'
import { PiezaCierre } from '@/componentes/PiezaCierre'
import { RotuloObra } from '@/componentes/RotuloObra'
import { categoriasConObras, obrasDestacadas, obrasVisibles } from '@/db/publico'
import { portadasDeCategorias } from '@/dominio/portadas'
import { URL_INSTAGRAM } from '@/sitio'
import estilos from './inicio.module.css'
import { textoModalidad } from './obras/filtros'

/** Obras que se ven en las fotos fijas de la portada y de los encargos. */
const SLUG_PORTADA = 'paz'
const SLUG_ENCARGOS = 'placa-colegio-del-huerto'

/** "lajas, tutores y vírgenes"; si el último ya lleva una "y", como "cuadros y murales", sólo comas. */
function enumerar(nombres: string[]): string {
  const lista = nombres.map((nombre) => nombre.toLowerCase())
  return lista[lista.length - 1].includes(' y ')
    ? lista.join(', ')
    : new Intl.ListFormat('es').format(lista)
}

export default async function Inicio() {
  const [destacadas, categorias, visibles] = await Promise.all([
    obrasDestacadas(),
    categoriasConObras(),
    obrasVisibles(),
  ])
  const portadas = portadasDeCategorias(categorias, visibles, destacadas)
  const obraDePortada = visibles.find((o) => o.slug === SLUG_PORTADA)
  const obraDeEncargos = visibles.find((o) => o.slug === SLUG_ENCARGOS)
  const modalidad = textoModalidad(destacadas)
  const hayTerminadas = visibles.some((o) => o.estado === 'disponible')

  return (
    <>
      <section className={estilos.portada} aria-labelledby="titulo-portada">
        <div className={estilos.marco}>
          <div className={estilos.textoPortada}>
            <h1 id="titulo-portada">
              <span className={estilos.linea}>Mosaico,</span>{' '}
              <span className={estilos.linea}>pieza por pieza</span>
            </h1>
            <p>
              Piezas que capturan la esencia de tus emociones y la transforman en una obra
              atemporal. Hechas a mano, por encargo.
            </p>
            <div className={estilos.acciones}>
              {visibles.length > 0 && <EnlaceBoton href="/obras">Ver las obras</EnlaceBoton>}
              <BotonConsulta breve />
            </div>
          </div>
          <Paloma className={estilos.paloma} />
          {obraDePortada && (
            <RotuloObra className={estilos.nombrePortada} obra={obraDePortada} antes="Esta es" />
          )}
        </div>
      </section>

      <Guarda />

      {portadas.length > 0 ? (
        <>
          <section className={estilos.categorias} aria-labelledby="titulo-categorias">
            <h2 id="titulo-categorias">¿Qué estás buscando?</h2>
            <MosaicoCategorias portadas={portadas} categorias={categorias} />
          </section>

          {destacadas.length > 0 && (
            <section className={estilos.destacadas} aria-labelledby="titulo-destacadas">
              <h2 id="titulo-destacadas">Obras destacadas</h2>
              {modalidad && <p className={estilos.modalidad}>{modalidad}</p>}
              <GrillaObras
                obras={destacadas}
                cierre={<PiezaCierre href="/obras" texto="Ver todas las obras" />}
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
            Hago mosaicos a mano
            {categorias.length > 0 && `: ${enumerar(categorias.map((c) => c.nombre))}`}.{' '}
            {hayTerminadas
              ? 'Podés elegir una obra ya terminada o encargarme una como las que ves acá.'
              : 'Podés encargarme una obra como las que ves acá.'}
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
          <BotonConsulta encargo variante="cobalto" />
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
          {obraDeEncargos && (
            <RotuloObra className={estilos.nombreEncargo} obra={obraDeEncargos} />
          )}
        </div>
      </section>
    </>
  )
}
