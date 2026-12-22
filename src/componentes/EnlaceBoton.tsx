import type { ReactNode } from 'react'
import Link from 'next/link'
import estilos from './BotonConsulta.module.css'

interface Props {
  href: string
  children: ReactNode
}

/** Enlace a otra página del sitio con el corte de `BotonConsulta`, en cobalto: el ámbar es para escribirle a Ceci. */
export function EnlaceBoton({ href, children }: Props) {
  return (
    <Link className={`${estilos.boton} ${estilos.cobalto} ${estilos.sinIcono}`} href={href}>
      {children}
    </Link>
  )
}
