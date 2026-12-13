'use client'

import { useRouter } from 'next/navigation'
import { useId, useState, type FormEvent } from 'react'
import { ingresar } from '../acciones'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import propios from './FormularioIngreso.module.css'

/** Ingreso con la clave. Tras entrar siempre va al panel, nunca a una dirección recibida. */
export function FormularioIngreso() {
  const idClave = useId()
  const router = useRouter()
  const [clave, setClave] = useState('')
  const [visible, setVisible] = useState(false)
  const { pendiente, aviso, ejecutar } = useAccion()

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (pendiente) return
    ejecutar(
      () => ingresar(clave),
      (r) => {
        if (r.ok) {
          router.replace('/panel')
          router.refresh()
        }
      },
    )
  }

  return (
    <main className={propios.pagina}>
      <div className={propios.tarjeta}>
        <h1>Panel</h1>
        <p className={estilos.ayuda}>Entrá con tu clave para cambiar precios y estados.</p>
        <form onSubmit={enviar} noValidate>
          <div className={estilos.campo}>
            <label htmlFor={idClave}>Clave</label>
            <div className={propios.fila}>
              <input
                id={idClave}
                className={estilos.entrada}
                type={visible ? 'text' : 'password'}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={aviso?.tipo === 'error' || undefined}
                autoFocus
              />
              <button
                type="button"
                className={estilos.boton}
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
          <Aviso aviso={aviso} />
          <button type="submit" className={`${estilos.boton} ${estilos.principal}`} disabled={pendiente}>
            {pendiente ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  )
}
