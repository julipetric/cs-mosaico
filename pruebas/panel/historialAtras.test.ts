import { describe, expect, it } from 'vitest'
import { alRetroceder } from '@/app/panel/historialAtras'

describe('alRetroceder', () => {
  it('sin entrada agregada, Atrás es una navegación normal', () => {
    expect(alRetroceder('ausente', false, false)).toEqual({ accion: 'dejar-pasar', centinela: 'ausente' })
  })

  it('al volver desde la entrada agregada pregunta y la entrada deja de estar', () => {
    expect(alRetroceder('puesto', false, false)).toEqual({ accion: 'preguntar', centinela: 'ausente' })
  })

  it('el retroceso que quita la entrada no llega al router ni pregunta', () => {
    expect(alRetroceder('retirando', false, false)).toEqual({ accion: 'tragar', centinela: 'ausente' })
  })

  it('al confirmar la salida deja pasar el retroceso al router', () => {
    expect(alRetroceder('ausente', true, false)).toEqual({ accion: 'dejar-pasar', centinela: 'ausente' })
    expect(alRetroceder('puesto', true, false).accion).toBe('dejar-pasar')
  })

  it('avanzar hasta la entrada agregada la vuelve a contar como puesta', () => {
    expect(alRetroceder('ausente', false, true)).toEqual({ accion: 'dejar-pasar', centinela: 'puesto' })
  })

  it('un segundo Atrás después de reponer la entrada vuelve a preguntar', () => {
    const primero = alRetroceder('puesto', false, false)
    expect(primero.centinela).toBe('ausente')
    // Se decide seguir editando: el hook vuelve a poner la entrada.
    expect(alRetroceder('puesto', false, false).accion).toBe('preguntar')
  })
})
