'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import estilos from './Dialogo.module.css'

interface Props {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  children: ReactNode
}

/**
 * Diálogo modal sobre el elemento nativo `<dialog>`: el navegador deja la página de fondo
 * inerte, cierra con Escape y mantiene el foco dentro. Al cerrar, el foco vuelve al control
 * que lo abrió. El contenido sólo existe mientras está abierto, así que cada apertura
 * empieza con el estado limpio. Un toque fuera del diálogo lo cierra.
 */
export function Dialogo({ abierto, onCerrar, titulo, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()
  const origen = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) {
      origen.current = document.activeElement as HTMLElement | null
      dialogo.showModal()
      // El control marcado con data-enfocar recibe el foco (y un campo queda seleccionado); sin marca, el navegador elige el primero.
      const inicial = dialogo.querySelector<HTMLElement>('[data-enfocar]')
      inicial?.focus()
      if (inicial instanceof HTMLInputElement) inicial.select()
    } else if (!abierto && dialogo.open) {
      dialogo.close()
    }
  }, [abierto])

  return (
    <dialog
      ref={ref}
      className={estilos.dialogo}
      aria-labelledby={idTitulo}
      onClose={() => {
        origen.current?.focus()
        onCerrar()
      }}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
    >
      {abierto && (
        <>
          <h2 id={idTitulo} className={estilos.titulo}>
            {titulo}
          </h2>
          {children}
        </>
      )}
    </dialog>
  )
}
