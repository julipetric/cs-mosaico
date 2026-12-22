'use client'

import { useEffect, useState, type ReactNode } from 'react'

/** Lo que tarda la rueda en retirarse entera, con sus retrasos. */
const DURACION = 2200

/** Vale mientras no se recarga la página: al volver al inicio la portada ya está a la vista. */
let yaSeVio = false

/** Contenedor de la paloma. Con `data-quieta` la rueda de teselas no vuelve a retirarse. */
export function MarcoPaloma({ className, children }: { className: string; children: ReactNode }) {
  const [quieta, setQuieta] = useState(() => yaSeVio)

  useEffect(() => {
    const fin = setTimeout(() => setQuieta(true), DURACION)
    return () => {
      clearTimeout(fin)
      yaSeVio = true
    }
  }, [])

  return (
    <div className={className} data-quieta={quieta ? '' : undefined}>
      {children}
    </div>
  )
}
