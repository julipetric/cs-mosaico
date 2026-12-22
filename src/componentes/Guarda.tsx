import estilos from './Guarda.module.css'

interface Props {
  /** Invierte y corre el dibujo para que dos guardas de una misma página no se vean iguales. */
  espejo?: boolean
}

/** Franja decorativa de teselas cortadas a mano que separa secciones. */
export function Guarda({ espejo = false }: Props) {
  return <div className={espejo ? `${estilos.guarda} ${estilos.espejo}` : estilos.guarda} aria-hidden="true" />
}
