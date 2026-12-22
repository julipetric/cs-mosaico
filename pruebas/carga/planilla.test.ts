import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { escapar, precioParaPlanilla } from '../../scripts/planilla.ts'

const RAIZ = fileURLToPath(new URL('../..', import.meta.url))
const RUTA_PLANILLA = fileURLToPath(new URL('../../fotos-originales/planilla.html', import.meta.url))

describe('escapar', () => {
  it('escapa los caracteres con sentido en HTML, incluidas las comillas', () => {
    expect(escapar(`<a href="x">Ana & 'Luis'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Ana &amp; &#39;Luis&#39;&lt;/a&gt;',
    )
  })

  it('deja el texto sin caracteres especiales igual', () => {
    expect(escapar('Koi turquesa, 20 × 25 cm')).toBe('Koi turquesa, 20 × 25 cm')
  })
})

describe('precioParaPlanilla', () => {
  it('sin precio dice que se consulta', () => {
    expect(precioParaPlanilla({ estado: 'por_encargo', precio: null })).toBe('Precio a consultar')
  })

  it('por encargo con precio dice desde', () => {
    expect(precioParaPlanilla({ estado: 'por_encargo', precio: 45000 })).toBe('desde $ 45.000')
  })

  it('disponible con precio muestra el precio', () => {
    expect(precioParaPlanilla({ estado: 'disponible', precio: 45000 })).toBe('$ 45.000')
  })

  it('una obra vendida no muestra precio', () => {
    expect(precioParaPlanilla({ estado: 'vendida', precio: 45000 })).toBe(
      'No se muestra (vendida)',
    )
  })
})

describe('scripts/planilla.ts', () => {
  it('importar el módulo no escribe la planilla', () => {
    const estado = () => (existsSync(RUTA_PLANILLA) ? statSync(RUTA_PLANILLA).mtimeMs : null)
    const antes = estado()

    execFileSync(
      process.execPath,
      ['--import', 'tsx', '--input-type=module', '-e', "await import('./scripts/planilla.ts')"],
      { cwd: RAIZ, stdio: 'pipe' },
    )

    expect(estado()).toBe(antes)
  }, 30_000)
})
