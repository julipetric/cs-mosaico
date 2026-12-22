'use client'

import type { MouseEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

/**
 * Enlace al catálogo. Quien vino de ahí vuelve al mismo lugar y con los mismos filtros, como con
 * el Atrás del navegador; quien entró por otro lado llega a la sección de la obra. Donde el
 * navegador no informa la página anterior, siempre lleva a la sección.
 */
export function VolverAObras({ seccion }: { seccion: string }) {
  const router = useRouter()

  function alTocar(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const historial = 'navigation' in window ? window.navigation : undefined
    const previa = historial?.entries()[(historial.currentEntry?.index ?? 0) - 1]?.url
    if (!previa || new URL(previa).pathname !== '/obras') return
    e.preventDefault()
    router.back()
  }

  return (
    <Link href={`/obras#${seccion}`} onClick={alTocar}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M20 12H5m6-6-6 6 6 6" />
      </svg>
      Obras
    </Link>
  )
}
