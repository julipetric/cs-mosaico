'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { filtrarObras, type FiltroEstado, type ObraDeLista } from '../buscar'
import estilos from '../panel.module.css'
import { Buscador } from './Buscador'
import { FilaObra } from './FilaObra'
import propios from './Lista.module.css'

function cantidad(n: number): string {
  return n === 1 ? '1 obra' : `${n} obras`
}

/** Lista del panel: búsqueda, filtro por estado, una fila por obra y el botón para agregar. */
export function ListaObras({
  obras,
  confirmacion,
  categoria,
}: {
  obras: ObraDeLista[]
  confirmacion: string | null
  /** Nombre de la categoría por la que viene filtrada la lista, o nulo si se ven todas. */
  categoria: string | null
}) {
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState<FiltroEstado>('todas')
  const [eliminada, setEliminada] = useState<string | null>(null)
  const cuenta = useRef<HTMLParagraphElement>(null)
  const confirmada = useRef<HTMLParagraphElement>(null)

  // Al volver del editor, el foco queda en la confirmación para que se lea y se vea.
  useEffect(() => {
    if (confirmacion) confirmada.current?.focus()
  }, [confirmacion])

  const visibles = filtrarObras(obras, texto, filtro)
  const hayFiltro = texto.trim() !== '' || filtro !== 'todas'

  return (
    <>
      <h1>Mis obras</h1>
      {confirmacion && (
        <p ref={confirmada} className={`${estilos.aviso} ${estilos.avisoOk} ${propios.confirmacion}`} role="status" tabIndex={-1}>
          {confirmacion}
        </p>
      )}
      {categoria && (
        <p className={propios.categoria}>
          Mostrando sólo la categoría «<strong>{categoria}</strong>».{' '}
          <Link href="/panel">Ver todas las obras</Link>
        </p>
      )}
      <Buscador texto={texto} onTexto={setTexto} filtro={filtro} onFiltro={setFiltro} />

      <p ref={cuenta} className={propios.cuenta} tabIndex={-1} role="status">
        {eliminada && `Se eliminó «${eliminada}». `}
        {hayFiltro ? `${cantidad(visibles.length)} de ${obras.length}` : cantidad(obras.length)}
      </p>

      {visibles.length === 0 ? (
        <p className={propios.vacio}>
          {obras.length === 0
            ? categoria
              ? 'Esta categoría no tiene obras.'
              : 'Todavía no hay obras. Tocá «Agregar obra» para cargar la primera.'
            : texto.trim() !== ''
              ? 'No hay obras con ese nombre. Probá con otro o con «Todas».'
              : 'No hay obras en este grupo.'}
        </p>
      ) : (
        <ul className={propios.lista}>
          {visibles.map((o) => (
            <FilaObra
              key={o.id}
              obra={o}
              onEliminada={(titulo) => {
                setEliminada(titulo)
                cuenta.current?.focus()
              }}
            />
          ))}
        </ul>
      )}

      <div className={propios.barraAgregar}>
        <Link href="/panel/obras/nueva" className={`${estilos.boton} ${estilos.principal} ${propios.agregar}`}>
          Agregar obra
        </Link>
      </div>
    </>
  )
}
