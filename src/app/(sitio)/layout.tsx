import type { Viewport } from 'next'
import type { ReactNode } from 'react'
import { Encabezado } from '@/componentes/Encabezado'
import { Guarda } from '@/componentes/Guarda'
import { Pie } from '@/componentes/Pie'
import estilos from './sitio.module.css'

export const viewport: Viewport = {
  themeColor: '#2b3336',
}

/** Marco del sitio público: tema de pizarra, encabezado, contenido y pie. */
export default function SitioLayout({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.sitio}>
      <a className={estilos.saltar} href="#contenido">
        Saltar al contenido
      </a>
      <Encabezado />
      <main id="contenido" className={estilos.contenido}>
        {children}
      </main>
      <Guarda espejo />
      <Pie />
    </div>
  )
}
