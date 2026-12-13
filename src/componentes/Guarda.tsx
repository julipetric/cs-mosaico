import type { CSSProperties } from 'react'
import estilos from './Guarda.module.css'
import { ALTO_GUARDA, ANCHO_GUARDA, TESELAS_GUARDA } from './guarda-teselas'

const COLORES = [
  estilos.cobalto,
  estilos.turquesa,
  estilos.celeste,
  estilos.terracota,
  estilos.ambar,
  estilos.tinta,
  estilos.petroleo,
]

const CENTRO = (TESELAS_GUARDA.length - 1) / 2

interface Props {
  /** Las teselas se acomodan una vez al cargar la página; se omite con `prefers-reduced-motion`. */
  animada?: boolean
  /** Invierte el sentido de la franja para que dos guardas de una misma página no repitan el dibujo. */
  espejo?: boolean
}

/** Franja decorativa de teselas irregulares que separa secciones. */
export function Guarda({ animada = false, espejo = false }: Props) {
  const clases = [estilos.guarda, animada && estilos.animada, espejo && estilos.espejo]
  return (
    <div className={clases.filter(Boolean).join(' ')} aria-hidden="true">
      <svg
        className={estilos.franja}
        width={ANCHO_GUARDA}
        height={ALTO_GUARDA}
        viewBox={`0 0 ${ANCHO_GUARDA} ${ALTO_GUARDA}`}
        focusable="false"
      >
        {TESELAS_GUARDA.map(([color, puntos], i) => (
          <polygon
            key={i}
            className={`${estilos.tesela} ${COLORES[color]}`}
            points={puntos}
            style={
              animada
                ? ({
                    '--retraso': `${Math.round(Math.abs(i - CENTRO) * 14)}ms`,
                    '--giro': `${((i * 37) % 11) - 5}deg`,
                  } as CSSProperties)
                : undefined
            }
          />
        ))}
      </svg>
    </div>
  )
}
