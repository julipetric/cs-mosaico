import estilos from './Corazon.module.css'
import { CLASES_CORAZON, TESELAS_CORAZON } from './corazon-teselas'

/** Logo de Ceci: corazón de teselas azules con borde blanco. Decorativo; el nombre va al lado. */
export function Corazon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="5 20 330 300"
      className={className ? `${estilos.corazon} ${className}` : estilos.corazon}
      aria-hidden="true"
      focusable="false"
    >
      {TESELAS_CORAZON.map(([clase, trazado], i) => (
        <path key={i} className={estilos[CLASES_CORAZON[clase]]} d={trazado} />
      ))}
    </svg>
  )
}
