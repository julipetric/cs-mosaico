import { describe, expect, it } from 'vitest'
import { dimensionesAchicadas } from '@/app/panel/achicar'

describe('dimensionesAchicadas', () => {
  it('lleva el lado mayor a 2000 px y conserva la proporción', () => {
    expect(dimensionesAchicadas(4000, 3000)).toEqual({ ancho: 2000, alto: 1500 })
    expect(dimensionesAchicadas(3000, 4000)).toEqual({ ancho: 1500, alto: 2000 })
  })
  it('no agranda una foto chica', () => {
    expect(dimensionesAchicadas(800, 600)).toEqual({ ancho: 800, alto: 600 })
  })
  it('nunca devuelve una dimensión de cero', () => {
    expect(dimensionesAchicadas(20000, 3)).toEqual({ ancho: 2000, alto: 1 })
  })
})
