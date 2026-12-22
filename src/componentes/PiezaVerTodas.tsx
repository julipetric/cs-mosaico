import Link from 'next/link'
import estilos from './PiezaVerTodas.module.css'

/** Tesela cobalto que cierra una grilla y lleva al resto de las obras. */
export function PiezaVerTodas({ href, texto }: { href: string; texto: string }) {
  return (
    <Link className={estilos.pieza} href={href}>
      <span>{texto}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </svg>
    </Link>
  )
}
