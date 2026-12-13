import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import estilos from './panel.module.css'

// El panel nunca se indexa, aunque el sitio sí lo haga, y no lleva medición de visitas.
export const metadata: Metadata = {
  title: { absolute: 'Panel' },
  description: 'Panel privado para mantener el catálogo.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#f6f7f7',
}

/** Marco del panel: tema claro común al ingreso y a las pantallas privadas. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return <div className={estilos.panel}>{children}</div>
}
