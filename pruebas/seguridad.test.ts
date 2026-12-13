import { describe, expect, it } from 'vitest'
import { encabezadosSeguridad } from '@/seguridad'

describe('encabezadosSeguridad', () => {
  const [regla, ...otras] = encabezadosSeguridad()
  const valor = (clave: string) => regla.headers.find((h) => h.key === clave)?.value

  it('es una sola regla sobre todas las rutas', () => {
    expect(otras).toEqual([])
    expect(regla.source).toBe('/:path*')
  })

  it('declara los cuatro encabezados', () => {
    expect(valor('X-Content-Type-Options')).toBe('nosniff')
    expect(valor('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(valor('X-Frame-Options')).toBe('DENY')
    expect(valor('Content-Security-Policy')).toBe("frame-ancestors 'none'")
  })
})
