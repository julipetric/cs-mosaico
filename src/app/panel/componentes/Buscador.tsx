'use client'

import { useId } from 'react'
import { FILTROS, type FiltroEstado } from '../buscar'
import estilos from '../panel.module.css'
import propios from './Lista.module.css'

interface Props {
  texto: string
  onTexto: (texto: string) => void
  filtro: FiltroEstado
  onFiltro: (filtro: FiltroEstado) => void
}

/** Búsqueda por nombre y filtro por estado. Escribir no mueve nada hasta que se filtra. */
export function Buscador({ texto, onTexto, filtro, onFiltro }: Props) {
  const id = useId()
  return (
    <div className={propios.buscador} role="search">
      <div className={estilos.campo}>
        <label htmlFor={id}>Buscar por nombre</label>
        <input
          id={id}
          type="search"
          className={estilos.entrada}
          value={texto}
          onChange={(e) => onTexto(e.target.value)}
          autoComplete="off"
          enterKeyHint="search"
          spellCheck={false}
        />
      </div>
      <fieldset className={propios.filtros}>
        <legend className={estilos.soloLector}>Mostrar</legend>
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            type="button"
            className={propios.filtro}
            aria-pressed={filtro === f.valor}
            onClick={() => onFiltro(f.valor)}
          >
            {f.texto}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
