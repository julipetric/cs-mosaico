import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registrarErroresDelPool } from '@/db/pool'

afterEach(() => vi.restoreAllMocks())

describe('registrarErroresDelPool', () => {
  it('sin escucha, un error emitido por el pool tira la excepción', () => {
    expect(() => new EventEmitter().emit('error', new Error('cortada'))).toThrow()
  })

  it('con la escucha, el error se registra sin la cadena de conexión y no se propaga', () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {})
    const pool = new EventEmitter()
    registrarErroresDelPool(pool)
    const error = Object.assign(new Error('postgres://usuario:secreta@host/base'), { code: '57P01' })
    expect(() => pool.emit('error', error)).not.toThrow()
    expect(registro).toHaveBeenCalledOnce()
    expect(String(registro.mock.calls[0])).toContain('57P01')
    expect(String(registro.mock.calls[0])).not.toContain('secreta')
  })
})
