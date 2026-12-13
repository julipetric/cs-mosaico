'use client'

import { useState, useTransition } from 'react'
import type { Resultado } from './resultado'

export interface AvisoAccion {
  tipo: 'ok' | 'error' | 'sesion'
  mensaje: string
}

const SIN_CONEXION = 'No hay conexión. Revisá tu internet y probá de nuevo.'

/**
 * Ejecuta una acción del servidor y guarda lo que hay que decirle a la persona.
 * `pendiente` es verdadero mientras la acción corre: los botones se deshabilitan con él,
 * así un doble toque no la repite. Con sesión vencida el aviso lo indica y lo escrito en
 * pantalla no se toca.
 */
export function useAccion() {
  const [pendiente, iniciar] = useTransition()
  const [aviso, setAviso] = useState<AvisoAccion | null>(null)

  function ejecutar(trabajo: () => Promise<Resultado>, alTerminar?: (r: Resultado) => void) {
    setAviso(null)
    iniciar(async () => {
      let resultado: Resultado
      try {
        resultado = await trabajo()
      } catch {
        setAviso({ tipo: 'error', mensaje: SIN_CONEXION })
        return
      }
      if (resultado.ok) {
        setAviso(resultado.mensaje ? { tipo: 'ok', mensaje: resultado.mensaje } : null)
      } else {
        setAviso({ tipo: resultado.motivo === 'sesion' ? 'sesion' : 'error', mensaje: resultado.mensaje })
      }
      alTerminar?.(resultado)
    })
  }

  return { pendiente, aviso, ejecutar, limpiar: () => setAviso(null), mostrar: setAviso }
}
