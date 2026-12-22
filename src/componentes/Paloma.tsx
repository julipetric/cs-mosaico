import type { CSSProperties } from 'react'
import { FotoSitio } from './FotoSitio'
import { MarcoPaloma } from './MarcoPaloma'
import { armarRueda } from './mosaico'
import estilos from './Paloma.module.css'

const ANILLOS = 7
const TESELAS = armarRueda(ANILLOS)

/** Colores de la rueda: dominan los azules del mosaico y del logo, con los vidrios vivos de las obras. */
const COLORES = [
  estilos.turquesa,
  estilos.cobalto,
  estilos.celeste,
  estilos.sol,
  estilos.turquesa,
  estilos.rosa,
  estilos.cobalto,
  estilos.celeste,
  estilos.coral,
  estilos.turquesa,
  estilos.hoja,
]

interface Props {
  className?: string
}

/**
 * Mosaico circular de la portada. La primera vez que se ve, una rueda de teselas de color ocupa el
 * lugar de la foto y se retira del centro hacia afuera hasta dejarla a la vista. Después las
 * teselas quedan transparentes y se encienden al pasar el puntero. La foto está siempre debajo:
 * con `prefers-reduced-motion` o sin animaciones se ve desde el comienzo.
 */
export function Paloma({ className }: Props) {
  return (
    <MarcoPaloma className={className ? `${estilos.paloma} ${className}` : estilos.paloma}>
      <FotoSitio
        nombre="paloma"
        ancho={1800}
        alto={1800}
        alt="Mosaico circular de una paloma blanca con una rama de olivo, sobre teselas turquesa, azules y verdes"
        tamanos="(min-width: 55em) min(1000px, 70vw), min(100vw - 2.5rem, 34rem)"
        prioridad
      />
      <svg
        className={estilos.rueda}
        viewBox="0 0 1000 1000"
        aria-hidden="true"
        focusable="false"
      >
        <circle className={estilos.lecho} cx="500" cy="500" r="512" />
        {TESELAS.map(({ puntos, anillo }, i) => (
          <polygon
            key={i}
            className={`${estilos.tesela} ${COLORES[(i * 7 + anillo * 3) % COLORES.length]}`}
            points={puntos}
            style={{ '--retraso': `${220 + anillo * 95 + ((i * 53) % 190)}ms` } as CSSProperties}
          />
        ))}
      </svg>
    </MarcoPaloma>
  )
}
