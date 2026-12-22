import estilos from './Corazon.module.css'
import { CLASES_CORAZON, TESELAS_CORAZON } from './corazon-teselas'

interface Props {
  className?: string
  /** Una tesela del centro aparece caída fuera de su lugar: el corazón al que le falta una pieza. */
  incompleto?: boolean
}

const TESELA_SUELTA = 45

/** Logo de Ceci: corazón de teselas azules con borde blanco. Decorativo; el nombre va al lado. */
export function Corazon({ className, incompleto = false }: Props) {
  return (
    <svg
      viewBox={incompleto ? '5 20 330 345' : '5 20 330 300'}
      className={className ? `${estilos.corazon} ${className}` : estilos.corazon}
      aria-hidden="true"
      focusable="false"
    >
      {TESELAS_CORAZON.map(([clase, trazado], i) => (
        <path
          key={i}
          className={
            incompleto && i === TESELA_SUELTA
              ? `${estilos[CLASES_CORAZON[clase]]} ${estilos.suelta}`
              : estilos[CLASES_CORAZON[clase]]
          }
          d={trazado}
        />
      ))}
    </svg>
  )
}
