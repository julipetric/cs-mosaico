'use client'

import { useLayoutEffect, useRef } from 'react'

/** Último desplazamiento de cada versión del catálogo, por su dirección. */
const lugares = new Map<string, number>()

/**
 * Restaura el lugar del catálogo al volver de un filtro a otro con el Atrás o el Adelante del
 * navegador. El navegador intenta restaurarlo cuando todavía está la grilla que se deja, que puede
 * ser más corta; acá se hace cuando la que corresponde ya está en la página.
 */
export function useLugarDelCatalogo(direccion: string) {
  const vuelveA = useRef<string | null>(null)

  useLayoutEffect(() => {
    if (vuelveA.current === direccion) {
      const lugar = lugares.get(direccion)
      if (lugar !== undefined) window.scrollTo({ top: lugar, behavior: 'instant' })
    }
    vuelveA.current = null

    const alVolver = () => {
      const { pathname, search } = window.location
      vuelveA.current = pathname + search === direccion ? null : pathname + search
    }
    // Entre el Atrás y la grilla que corresponde, el desplazamiento no es de quien mira.
    const alDesplazar = () => {
      if (vuelveA.current === null) lugares.set(direccion, window.scrollY)
    }
    window.addEventListener('popstate', alVolver)
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => {
      window.removeEventListener('popstate', alVolver)
      window.removeEventListener('scroll', alDesplazar)
    }
  }, [direccion])
}
