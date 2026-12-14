'use client'

import Link from 'next/link'
import { useId, useRef, useState, type FormEvent } from 'react'
import { agregarCategoria } from '../acciones'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import { FilaCategoria, MAXIMO_NOMBRE } from './FilaCategoria'
import propios from './Categorias.module.css'

export interface CategoriaDeLista {
  id: string
  nombre: string
  slug: string
  descripcion: string | null
  medidas: string | null
  tiempoEncargo: string | null
  /** Obras de la categoría, visibles u ocultas. */
  obras: number
}

/** Pantalla de categorías: alta, y por cada una su cantidad de obras, edición y borrado. */
export function ListaCategorias({ categorias }: { categorias: CategoriaDeLista[] }) {
  const idCampo = useId()
  const idAyuda = useId()
  const [nombre, setNombre] = useState('')
  const [anuncio, setAnuncio] = useState<string | null>(null)
  const { pendiente, aviso, ejecutar } = useAccion()
  const anunciado = useRef<HTMLParagraphElement>(null)

  function anunciar(texto: string) {
    setAnuncio(texto)
    // El elemento ya existe cuando el texto cambia, pero un foco programático lo deja a la vista.
    queueMicrotask(() => anunciado.current?.focus())
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    const texto = nombre.trim()
    ejecutar(
      () => agregarCategoria(texto),
      (r) => {
        if (!r.ok) return
        setNombre('')
        anunciar(`Se agregó «${texto}».`)
      },
    )
  }

  return (
    <>
      <p>
        <Link href="/panel" className={propios.volver}>
          ← Volver a mis obras
        </Link>
      </p>
      <h1>Categorías</h1>

      <form onSubmit={enviar} noValidate className={propios.alta}>
        <div className={estilos.campo}>
          <label htmlFor={idCampo}>Agregar categoría</label>
          <div className={propios.altaFila}>
            <input
              id={idCampo}
              className={estilos.entrada}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={MAXIMO_NOMBRE + 20}
              autoComplete="off"
              aria-describedby={idAyuda}
              aria-invalid={aviso?.tipo === 'error' || undefined}
            />
            <button
              type="submit"
              className={`${estilos.boton} ${estilos.principal}`}
              disabled={pendiente}
            >
              {pendiente ? 'Agregando…' : 'Agregar'}
            </button>
          </div>
          <p id={idAyuda} className={estilos.ayuda}>
            Hasta {MAXIMO_NOMBRE} letras, por ejemplo «Mandalas».
          </p>
        </div>
        <div role="alert">
          {aviso && aviso.tipo !== 'ok' && <Aviso aviso={aviso} enRegion />}
        </div>
      </form>

      <p
        ref={anunciado}
        className={`${estilos.aviso} ${estilos.avisoOk} ${propios.anuncio}`}
        role="status"
        tabIndex={-1}
        hidden={anuncio === null}
      >
        {anuncio}
      </p>

      <p className={estilos.ayuda}>
        Las categorías que no tienen obras visibles no aparecen en la página.
      </p>

      <ul className={propios.lista}>
        {categorias.map((c) => (
          <FilaCategoria key={c.id} categoria={c} onCambio={anunciar} />
        ))}
      </ul>
    </>
  )
}
