import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import estilos from './PiezaCierre.module.css'

interface Props {
  href: string
  texto: string
  /** Renglón chico al lado del ícono: por dónde se va al tocar la pieza. */
  detalle?: string
  /** `--vidrio` y `--sobre-vidrio` de la tesela; sin ellos es cobalto. */
  vidrio?: CSSProperties
  /** Ícono que anticipa a dónde lleva; por defecto, una flecha a la derecha. */
  icono?: ReactNode
}

/** Tesela de color que completa la última fila de una grilla y dice cómo seguir. */
export function PiezaCierre({ href, texto, detalle, vidrio, icono }: Props) {
  const contenido = (
    <>
      <span className={estilos.texto}>{texto}</span>
      <span className={estilos.salida}>
        {icono ?? <Flecha />}
        {detalle}
      </span>
    </>
  )
  // Un ancla de la misma página o un sitio externo los abre el navegador, que también lleva el foco.
  return href.startsWith('/') ? (
    <Link className={estilos.pieza} style={vidrio} href={href}>
      {contenido}
    </Link>
  ) : (
    <a className={estilos.pieza} style={vidrio} href={href}>
      {contenido}
    </a>
  )
}

export function Flecha({ arriba = false }: { arriba?: boolean }) {
  return (
    <svg className={estilos.flecha} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={arriba ? 'M12 20V5m-6 6 6-6 6 6' : 'M4 12h15m-6-6 6 6-6 6'} />
    </svg>
  )
}
