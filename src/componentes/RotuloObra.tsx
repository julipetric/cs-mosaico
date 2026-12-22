import Link from 'next/link'
import type { Obra } from '@/dominio/obra'
import estilos from './RotuloObra.module.css'

interface Props {
  obra: Pick<Obra, 'slug' | 'titulo'>
  /** Texto que va antes del nombre. */
  antes?: string
  className?: string
}

/** Nombre de la obra que se ve en una foto del sitio, sobre una tesela que lleva a su ficha. */
export function RotuloObra({ obra, antes, className }: Props) {
  return (
    <Link
      className={className ? `${estilos.rotulo} ${className}` : estilos.rotulo}
      href={`/obras/${obra.slug}`}
    >
      {antes ? `${antes} ${obra.titulo}` : obra.titulo}
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </svg>
    </Link>
  )
}
