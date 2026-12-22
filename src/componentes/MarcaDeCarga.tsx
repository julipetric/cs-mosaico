'use client'

import { useLinkStatus } from 'next/link'
import estilos from './MarcaDeCarga.module.css'

/**
 * Línea que avanza dentro de un enlace mientras llega la página que abre. Va adentro de un `Link`,
 * que tiene que estar posicionado; quien la usa le da el lugar con `className`.
 */
export function MarcaDeCarga({ className }: { className?: string }) {
  const { pending } = useLinkStatus()
  return (
    <span
      className={className ? `${estilos.marca} ${className}` : estilos.marca}
      data-cargando={pending || undefined}
      aria-hidden="true"
    />
  )
}
