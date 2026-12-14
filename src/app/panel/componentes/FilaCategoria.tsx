'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { borrarCategoria, guardarCategoria } from '../acciones'
import { LIMITES } from '../formulario'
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

function valoresDe(c: CategoriaDeLista) {
  return {
    nombre: c.nombre,
    descripcion: c.descripcion ?? '',
    medidas: c.medidas ?? '',
    tiempoEncargo: c.tiempoEncargo ?? '',
  }
}

type Valores = ReturnType<typeof valoresDe>

interface Props {
  categoria: CategoriaDeLista
  /** Se llama con el texto a anunciar cuando un cambio ya quedó guardado. */
  onCambio: (texto: string) => void
}

/** Una categoría con su cantidad de obras, la edición en la misma fila y el borrado. */
export function FilaCategoria({ categoria, onCambio }: Props) {
  const router = useRouter()
  const idCampo = useId()
  const idAyuda = useId()
  const idAviso = useId()
  const [editando, setEditando] = useState(false)
  const [valores, setValores] = useState<Valores>(() => valoresDe(categoria))
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [confirmando, setConfirmando] = useState(false)
  const [conObras, setConObras] = useState(false)
  const { pendiente, aviso, ejecutar, limpiar } = useAccion()
  const botonEditar = useRef<HTMLButtonElement>(null)
  const volverAlBoton = useRef(false)

  // Al cerrar la edición, el foco vuelve al botón que la abrió.
  useEffect(() => {
    if (!editando && volverAlBoton.current) {
      volverAlBoton.current = false
      botonEditar.current?.focus()
    }
  }, [editando])

  function cerrarEdicion() {
    volverAlBoton.current = true
    setEditando(false)
    limpiar()
  }

  function guardar(e: FormEvent) {
    e.preventDefault()
    const nuevos: Valores = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim(),
      medidas: valores.medidas.trim(),
      tiempoEncargo: valores.tiempoEncargo.trim(),
    }
    const actuales = valoresDe(categoria)
    if ((Object.keys(nuevos) as (keyof Valores)[]).every((k) => nuevos[k] === actuales[k])) {
      cerrarEdicion()
      return
    }
    setCampos({})
    ejecutar(
      () => guardarCategoria(categoria.id, nuevos),
      (r) => {
        if (!r.ok) {
          setCampos(r.campos ?? {})
          return
        }
        volverAlBoton.current = true
        setEditando(false)
        onCambio(
          nuevos.nombre === categoria.nombre
            ? `Se guardaron los cambios de «${categoria.nombre}».`
            : `«${categoria.nombre}» ahora se llama «${nuevos.nombre}».`,
        )
        router.refresh()
      },
    )
  }

  /** Atributos comunes de un campo. Un error sin campo señalado es del nombre. */
  const campo = (nombre: keyof Valores, ayuda?: string) => {
    const conError =
      aviso?.tipo === 'error' &&
      (Object.keys(campos).length === 0 ? nombre === 'nombre' : nombre in campos)
    return {
      id: `${idCampo}-${nombre}`,
      className: estilos.entrada,
      value: valores[nombre],
      autoComplete: 'off',
      'aria-invalid': conError || undefined,
      'aria-describedby': [ayuda, conError ? idAviso : undefined].filter(Boolean).join(' ') || undefined,
      onChange: (e: { target: { value: string } }) =>
        setValores((v) => ({ ...v, [nombre]: e.target.value })),
    }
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
            <label htmlFor={`${idCampo}-nombre`}>Nombre de «{categoria.nombre}»</label>
            <input {...campo('nombre')} maxLength={MAXIMO_NOMBRE + 20} autoFocus />
          </div>
          <div className={estilos.campo}>
            <label htmlFor={`${idCampo}-descripcion`}>Descripción</label>
            <textarea
              {...campo('descripcion')}
              className={`${estilos.entrada} ${propios.area}`}
              maxLength={LIMITES.categoriaDescripcion}
              rows={3}
            />
          </div>
          <div className={estilos.campo}>
            <label htmlFor={`${idCampo}-medidas`}>Medidas</label>
            <input
              {...campo('medidas', idAyuda)}
              maxLength={LIMITES.medidas}
              placeholder="Por ejemplo, 30 × 40 cm"
            />
          </div>
          <div className={estilos.campo}>
            <label htmlFor={`${idCampo}-tiempoEncargo`}>Tiempo de encargo</label>
            <input
              {...campo('tiempoEncargo', idAyuda)}
              maxLength={LIMITES.tiempoEncargo}
              placeholder="Por ejemplo, 7 días"
            />
          </div>
          <p id={idAyuda} className={estilos.ayuda}>
            Las medidas y el tiempo valen para las obras de la categoría que no tengan los suyos.
          </p>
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
            ref={botonEditar}
            type="button"
            className={estilos.boton}
            onClick={() => {
              setValores(valoresDe(categoria))
              setCampos({})
              setConObras(false)
              limpiar()
              setEditando(true)
            }}
          >
            Editar<span className={estilos.soloLector}> «{categoria.nombre}»</span>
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
