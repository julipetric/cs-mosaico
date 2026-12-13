'use client'

import { useCallback, useEffect, useRef } from 'react'
import { alRetroceder, type Centinela } from './historialAtras'

const MARCA = 'editorSalida'
const ESPERA_MAXIMA_MS = 600
const ESPERA_SALIDA_MS = 1500

/**
 * Pide confirmación cuando se retrocede con el botón Atrás o el gesto del celular mientras
 * hay cambios sin guardar. Mientras `activo`, agrega una entrada de historial con la misma
 * dirección; al retroceder, la página se queda donde está y se llama a `alIntentarSalir`.
 * Al dejar de estar `activo` la entrada se quita, así Atrás vuelve a comportarse normal y
 * no quedan entradas de más.
 *
 * - `confirmar`: sale hacia donde habría ido Atrás.
 * - `reponer`: se decidió seguir editando; vuelve a poner la entrada.
 * - `liberar`: quita la entrada y resuelve cuando el historial quedó limpio; se llama antes
 *   de cualquier otra navegación para que no sobre una entrada.
 *
 * Next.js completa el estado de las entradas que se agregan con `history.pushState`, de modo
 * que la entrada agregada también es válida para el router.
 */
export function useConfirmarAtras(activo: boolean, alIntentarSalir: () => void) {
  const centinela = useRef<Centinela>('ausente')
  const saliendo = useRef(false)
  const volverAPoner = useRef(false)
  const esperando = useRef<(() => void)[]>([])
  const intentar = useRef(alIntentarSalir)
  const activoRef = useRef(activo)
  const temporizadores = useRef(new Set<ReturnType<typeof setTimeout>>())

  useEffect(() => {
    intentar.current = alIntentarSalir
    activoRef.current = activo
  })

  const poner = useCallback(() => {
    if (centinela.current === 'retirando') {
      volverAPoner.current = true
      return
    }
    if (centinela.current === 'puesto') return
    window.history.pushState({ [MARCA]: true }, '')
    centinela.current = 'puesto'
  }, [])

  const retirar = useCallback(() => {
    volverAPoner.current = false
    if (centinela.current !== 'puesto') return
    centinela.current = 'retirando'
    window.history.back()
  }, [])

  useEffect(() => {
    function alVolver(e: PopStateEvent) {
      const { accion, centinela: siguiente } = alRetroceder(
        centinela.current,
        saliendo.current,
        (e.state as Record<string, unknown> | null)?.[MARCA] === true,
      )
      centinela.current = siguiente
      if (accion === 'dejar-pasar') return
      // Antes que el router: él no debe procesar un retroceso que se atiende acá.
      e.stopImmediatePropagation()
      if (accion === 'preguntar') {
        intentar.current()
        return
      }
      const pendientes = esperando.current.splice(0)
      for (const resolver of pendientes) resolver()
      if (volverAPoner.current) {
        volverAPoner.current = false
        poner()
      }
    }
    window.addEventListener('popstate', alVolver, true)
    return () => window.removeEventListener('popstate', alVolver, true)
  }, [poner])

  // Al dejar la pantalla no puede quedar nada pendiente que toque el historial de otra.
  useEffect(() => {
    const pendientes = temporizadores.current
    return () => {
      for (const t of pendientes) clearTimeout(t)
      pendientes.clear()
    }
  }, [])

  useEffect(() => {
    if (activo) poner()
    else retirar()
  }, [activo, poner, retirar])

  const liberar = useCallback(() => {
    if (centinela.current === 'ausente') return Promise.resolve()
    return new Promise<void>((resolver) => {
      esperando.current.push(resolver)
      const t = setTimeout(() => {
        temporizadores.current.delete(t)
        resolver()
      }, ESPERA_MAXIMA_MS)
      temporizadores.current.add(t)
      retirar()
    })
  }, [retirar])

  const confirmar = useCallback(() => {
    saliendo.current = true
    window.history.back()
    // Sin entrada anterior a la que volver, Atrás no hace nada: la página sigue y vuelve a
    // proteger los cambios.
    const t = setTimeout(() => {
      temporizadores.current.delete(t)
      saliendo.current = false
      if (activoRef.current) {
        centinela.current = 'ausente'
        poner()
      }
    }, ESPERA_SALIDA_MS)
    temporizadores.current.add(t)
  }, [poner])

  const reponer = useCallback(() => {
    if (saliendo.current || !activoRef.current) return
    poner()
  }, [poner])

  return { liberar, confirmar, reponer }
}
