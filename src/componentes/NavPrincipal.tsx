'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Accesos a las secciones, en el orden en que aparecen en el inicio. */
export function EnlacesPrincipales({ ruta }: { ruta?: string }) {
  const enObras = ruta === '/obras' || ruta?.startsWith('/obras/')
  return (
    <>
      {/* La ficha de una obra está dentro de la sección sin ser su página: de ahí `true`. */}
      <Link href="/obras" aria-current={enObras ? (ruta === '/obras' ? 'page' : 'true') : undefined}>
        Obras
      </Link>
      <Link href="/#ceci">Sobre mí</Link>
      <Link href="/#encargos">Encargos</Link>
    </>
  )
}

/** Los mismos accesos con la sección actual marcada, según la dirección. */
export function NavPrincipal() {
  return <EnlacesPrincipales ruta={usePathname()} />
}
