import type { Metadata } from 'next'
import { Grenze, Rosario } from 'next/font/google'
import type { ReactNode } from 'react'
import { metaRobots } from '@/indexacion'
import { urlSitio } from '@/sitio'
import './globals.css'

const grenze = Grenze({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--grenze',
  display: 'swap',
})

const rosario = Rosario({
  subsets: ['latin'],
  variable: '--rosario',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(urlSitio()),
  title: {
    default: 'Ceci Schaller, mosaico',
    template: '%s · Ceci Schaller, mosaico',
  },
  description:
    'Piezas que capturan la esencia de tus emociones y la transforman en una obra atemporal.',
  // Sin `INDEXAR=si` ninguna página se indexa; el valor se lee al construir.
  robots: metaRobots(),
}

export default function RaizLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className={`${grenze.variable} ${rosario.variable}`}>
      <body>{children}</body>
    </html>
  )
}
