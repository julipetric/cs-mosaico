import type { ReactNode } from 'react'

export const metadata = {
  title: 'Ceci Schaller',
}

export default function RaizLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
