'use client'

import { useLayoutEffect } from 'react'

/** Pausa del desplazamiento, en milisegundos, tras la que se anota el lugar. */
const PAUSA = 150

/**
 * Restaura el lugar del catálogo al volver con el Atrás o el Adelante del navegador y al recargar.
 * El navegador intenta restaurarlo cuando las obras todavía no llegaron, o está la grilla que se
 * deja, y la página puede ser más corta; acá se hace con la que corresponde ya en su lugar. Se
 * anota en la entrada del historial: una visita nueva por un enlace no lo tiene y empieza arriba.
 */
export function useLugarDelCatalogo(direccion: string) {
  useLayoutEffect(() => {
    const lugar: unknown = window.history.state?.lugar
    if (typeof lugar === 'number') window.scrollTo({ top: lugar, behavior: 'instant' })

    const propia = window.location.href
    let espera: number | undefined
    const anotar = () => {
      // Entre el Atrás y la grilla que corresponde, el desplazamiento no es de quien mira.
      if (window.location.href !== propia) return
      window.history.replaceState({ ...window.history.state, lugar: window.scrollY }, '')
    }
    const alDesplazar = () => {
      window.clearTimeout(espera)
      espera = window.setTimeout(anotar, PAUSA)
    }
    window.addEventListener('scroll', alDesplazar, { passive: true })
    window.addEventListener('pagehide', anotar)
    return () => {
      window.clearTimeout(espera)
      window.removeEventListener('scroll', alDesplazar)
      window.removeEventListener('pagehide', anotar)
    }
  }, [direccion])
}
