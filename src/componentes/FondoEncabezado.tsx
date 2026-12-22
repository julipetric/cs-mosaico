'use client'

import { usePathname } from 'next/navigation'
import estilos from './Encabezado.module.css'

/**
 * Cielo del encabezado. En el inicio y en el catálogo el fondo lo pone la portada de la página, que
 * empieza detrás del encabezado: ahí es transparente. Se decide por la dirección porque el router
 * conserva en el documento las páginas visitadas.
 */
export function FondoEncabezado() {
  const ruta = usePathname()
  const clases = [
    estilos.fondo,
    (ruta === '/' || ruta === '/obras') && estilos.transparente,
    ruta === '/' && estilos.sobreFoto,
  ]
  return <span className={clases.filter(Boolean).join(' ')} aria-hidden="true" />
}
