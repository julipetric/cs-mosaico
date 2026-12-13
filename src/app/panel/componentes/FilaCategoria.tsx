'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { borrarCategoria, guardarNombreCategoria } from '../acciones'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import { Dialogo } from './Dialogo'
import propios from './Categorias.module.css'
import dialogo from './DialogoPrecio.module.css'
import type { CategoriaDeLista } from './ListaCategorias'

/** Límite de caracteres del nombre; la acción del servidor aplica el mismo. */
export const MAXIMO_NOMBRE = 40

export function textoDeObras(n: number): string {
  return n === 0 ? 'Sin obras' : n === 1 ? '1 obra' : `${n} obras`
}

interface Props {
  categoria: CategoriaDeLista
  /** Se llama con el texto a anunciar cuando un cambio ya quedó guardado. */
  onCambio: (texto: string) => void
}

/** Una categoría con su cantidad de obras, el cambio de nombre en la misma fila y el borrado. */
export function FilaCategoria({ categoria, onCambio }: Props) {
  const router = useRouter()
  const idCampo = useId()
  const idAviso = useId()
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(categoria.nombre)
  const [confirmando, setConfirmando] = useState(false)
  const [conObras, setConObras] = useState(false)
  const { pendiente, aviso, ejecutar, limpiar } = useAccion()
  const botonNombre = useRef<HTMLButtonElement>(null)
  const volverAlBoton = useRef(false)

  // Al cerrar el cambio de nombre, el foco vuelve al botón que lo abrió.
  useEffect(() => {
    if (!editando && volverAlBoton.current) {
      volverAlBoton.current = false
      botonNombre.current?.focus()
    }
  }, [editando])

  function cerrarEdicion() {
    volverAlBoton.current = true
    setEditando(false)
    limpiar()
  }

  function guardar(e: FormEvent) {
    e.preventDefault()
    const nuevo = texto.trim()
    if (nuevo === categoria.nombre) {
      cerrarEdicion()
      return
    }
    ejecutar(
      () => guardarNombreCategoria(categoria.id, nuevo),
      (r) => {
        if (!r.ok) return
        volverAlBoton.current = true
        setEditando(false)
        onCambio(`«${categoria.nombre}» ahora se llama «${nuevo}».`)
        router.refresh()
      },
    )
  }

  function alTeclear(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      cerrarEdicion()
    }
  }

  function intentarBorrar() {
    limpiar()
    if (categoria.obras > 0) setConObras(true)
    else setConfirmando(true)
  }

  return (
    <li className={propios.fila}>
      <div className={propios.datos}>
        <h2 className={propios.nombre}>{categoria.nombre}</h2>
        <p className={propios.cuenta}>{textoDeObras(categoria.obras)}</p>
      </div>

      {editando ? (
        <form onSubmit={guardar} onKeyDown={alTeclear} noValidate className={propios.edicion}>
          <div className={estilos.campo}>
            <label htmlFor={idCampo}>Nuevo nombre de «{categoria.nombre}»</label>
            <input
              id={idCampo}
              className={estilos.entrada}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={MAXIMO_NOMBRE + 20}
              autoComplete="off"
              aria-describedby={idAviso}
              aria-invalid={aviso?.tipo === 'error' || undefined}
              autoFocus
            />
          </div>
          <div className={propios.botones}>
            <button type="button" className={estilos.boton} onClick={cerrarEdicion}>
              Cancelar
            </button>
            <button type="submit" className={`${estilos.boton} ${estilos.principal}`} disabled={pendiente}>
              {pendiente ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      ) : (
        <div className={propios.botones}>
          <button
            ref={botonNombre}
            type="button"
            className={estilos.boton}
            onClick={() => {
              setTexto(categoria.nombre)
              setConObras(false)
              limpiar()
              setEditando(true)
            }}
          >
            Cambiar nombre
            <span className={estilos.soloLector}> de «{categoria.nombre}»</span>
          </button>
          <button type="button" className={`${estilos.boton} ${estilos.peligroSuave}`} onClick={intentarBorrar}>
            Borrar<span className={estilos.soloLector}> «{categoria.nombre}»</span>
          </button>
        </div>
      )}

      <div id={idAviso} role="alert" className={propios.avisos}>
        {aviso && aviso.tipo !== 'ok' && <Aviso aviso={aviso} enRegion />}
      </div>

      {conObras && (
        <div className={propios.explicacion} role="status">
          <p>
            No se puede borrar «<strong>{categoria.nombre}</strong>»: tiene {textoDeObras(categoria.obras)}
            , ocultas incluidas. Pasalas a otra categoría o eliminalas primero.
          </p>
          <div className={propios.botones}>
            <Link
              className={`${estilos.boton} ${estilos.principal}`}
              href={`/panel?categoria=${encodeURIComponent(categoria.slug)}`}
            >
              Ver sus obras
            </Link>
            <button type="button" className={estilos.boton} onClick={() => setConObras(false)}>
              Entendido
            </button>
          </div>
        </div>
      )}

      <Dialogo abierto={confirmando} onCerrar={() => setConfirmando(false)} titulo="¿Borrar esta categoría?">
        <ConfirmarBorrado
          nombre={categoria.nombre}
          id={categoria.id}
          onCerrar={() => setConfirmando(false)}
          onBorrada={() => {
            setConfirmando(false)
            onCambio(`Se borró «${categoria.nombre}».`)
            router.refresh()
          }}
        />
      </Dialogo>
    </li>
  )
}

function ConfirmarBorrado({
  nombre,
  id,
  onCerrar,
  onBorrada,
}: {
  nombre: string
  id: string
  onCerrar: () => void
  onBorrada: () => void
}) {
  const { pendiente, aviso, ejecutar } = useAccion()
  return (
    <>
      <p>
        Vas a borrar «<strong>{nombre}</strong>». No tiene obras. Si la necesitás más adelante, la
        podés volver a agregar.
      </p>
      <div className={dialogo.mensaje}>
        <Aviso aviso={aviso} />
      </div>
      <div className={dialogo.acciones}>
        <button type="button" className={estilos.boton} onClick={onCerrar} data-enfocar>
          Cancelar
        </button>
        <button
          type="button"
          className={`${estilos.boton} ${estilos.peligro}`}
          disabled={pendiente}
          onClick={() =>
            ejecutar(
              () => borrarCategoria(id),
              (r) => r.ok && onBorrada(),
            )
          }
        >
          {pendiente ? 'Borrando…' : 'Borrar categoría'}
        </button>
      </div>
    </>
  )
}
