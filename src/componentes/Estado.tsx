import { etiquetaEstado, type Obra } from '@/dominio/obra'
import estilos from './Estado.module.css'

interface Props {
  obra: Pick<Obra, 'estado' | 'stock'>
}

/**
 * Estado de una obra con su tesela: llena si está disponible, a medio llenar si se hace por encargo
 * y partida si se vendió. La forma acompaña al texto, así el estado no depende del color.
 */
export function Estado({ obra }: Props) {
  return (
    <span className={`${estilos.estado} ${estilos[obra.estado]}`}>
      <svg
        className={estilos.tesela}
        viewBox="0 0 14 14"
        width="14"
        height="14"
        aria-hidden="true"
        focusable="false"
      >
        {obra.estado === 'disponible' && <path d="M1 2.2 12.4 1 13 12.4 2 13Z" />}
        {obra.estado === 'por_encargo' && (
          <>
            <path className={estilos.contorno} d="M2 3 11.8 2 12.2 11.6 2.8 12.2Z" />
            <path className={estilos.mitad} d="M12 2.2 12.2 11.6 2.8 12.2Z" />
          </>
        )}
        {obra.estado === 'vendida' && (
          <>
            <path d="M1 2.2 7.8 1.5 3.4 12.9 2 13Z" />
            <path d="M10.6 1.2 12.4 1 13 12.4 6.2 12.8Z" />
          </>
        )}
      </svg>
      {etiquetaEstado(obra)}
    </span>
  )
}
