'use client'

import { useId, useState, type FormEvent } from 'react'
import { formatearPrecio } from '@/dominio/precio'
import { guardarPrecio } from '../acciones'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import { Dialogo } from './Dialogo'
import propios from './DialogoPrecio.module.css'

interface Props {
  obra: { id: string; titulo: string; precio: number | null }
  abierto: boolean
  onCerrar: () => void
  /** Se llama cuando el precio ya quedó guardado. */
  onGuardado?: () => void
}

function Formulario({ obra, onCerrar, onGuardado }: Pick<Props, 'obra' | 'onCerrar' | 'onGuardado'>) {
  const idCampo = useId()
  const idAyuda = useId()
  const [texto, setTexto] = useState(obra.precio === null ? '' : formatearPrecio(obra.precio).slice(2))
  const { pendiente, aviso, ejecutar } = useAccion()

  function enviar(e: FormEvent) {
    e.preventDefault()
    ejecutar(
      () => guardarPrecio(obra.id, texto),
      (r) => {
        if (r.ok) {
          onGuardado?.()
          onCerrar()
        }
      },
    )
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className={estilos.campo}>
        <label htmlFor={idCampo}>Precio en pesos de «{obra.titulo}»</label>
        <input
          id={idCampo}
          className={estilos.entrada}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={40}
          placeholder="45.000"
          aria-describedby={idAyuda}
          aria-invalid={aviso?.tipo === 'error' || undefined}
          data-enfocar
        />
        <p id={idAyuda} className={estilos.ayuda}>
          Si lo dejás vacío, la página dice «Precio a consultar».
        </p>
      </div>
      <div className={propios.mensaje}>
        <Aviso aviso={aviso} />
      </div>
      <div className={propios.acciones}>
        <button type="button" className={estilos.boton} onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" className={`${estilos.boton} ${estilos.principal}`} disabled={pendiente}>
          {pendiente ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

/** Cambia el precio de una obra. Vacío significa «sin precio». */
export function DialogoPrecio({ obra, abierto, onCerrar, onGuardado }: Props) {
  return (
    <Dialogo abierto={abierto} onCerrar={onCerrar} titulo="Cambiar el precio">
      <Formulario obra={obra} onCerrar={onCerrar} onGuardado={onGuardado} />
    </Dialogo>
  )
}
