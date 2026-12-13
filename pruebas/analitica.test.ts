import { describe, expect, it } from 'vitest'
import { descartarPanel } from '@/analitica'

const evento = (url: string) => ({ type: 'pageview' as const, url })

describe('descartarPanel', () => {
  it('descarta el panel y todo lo que cuelga de él', () => {
    expect(descartarPanel(evento('https://csmosaico.vercel.app/panel'))).toBeNull()
    expect(descartarPanel(evento('https://csmosaico.vercel.app/panel/'))).toBeNull()
    expect(descartarPanel(evento('https://csmosaico.vercel.app/panel/obras/nueva'))).toBeNull()
    expect(descartarPanel(evento('/panel/ingreso?siguiente=%2Fpanel'))).toBeNull()
    expect(descartarPanel(evento('http://localhost:3000/panel#x'))).toBeNull()
  })

  it('descarta la ruta aunque la letra venga codificada', () => {
    expect(descartarPanel(evento('https://csmosaico.vercel.app/%70anel/obras'))).toBeNull()
  })

  it('deja pasar el resto del sitio, incluso rutas que sólo empiezan igual', () => {
    for (const url of [
      'https://csmosaico.vercel.app/',
      'https://csmosaico.vercel.app/obras',
      'https://csmosaico.vercel.app/obras/panel',
      'https://csmosaico.vercel.app/panelista',
      'https://csmosaico.vercel.app/obras?origen=/panel',
    ]) {
      const e = evento(url)
      expect(descartarPanel(e)).toBe(e)
    }
  })

  it('deja pasar un evento con una dirección que no se puede interpretar', () => {
    const e = evento('http://')
    expect(descartarPanel(e)).toBe(e)
  })
})
