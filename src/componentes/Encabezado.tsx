import { Suspense } from 'react'
import Link from 'next/link'
import { Corazon } from './Corazon'
import estilos from './Encabezado.module.css'
import { FondoEncabezado } from './FondoEncabezado'
import { EnlacesPrincipales, NavPrincipal } from './NavPrincipal'

/** Encabezado del sitio: logo y accesos a las secciones del inicio y al catálogo. */
export function Encabezado() {
  return (
    <header className={estilos.encabezado}>
      {/* En una ficha que no se prerenderizó la dirección se conoce recién al pedirla. */}
      <Suspense fallback={<span className={estilos.fondo} aria-hidden="true" />}>
        <FondoEncabezado />
      </Suspense>
      <Link className={estilos.logo} href="/">
        <Corazon className={estilos.corazon} />
        <span className={estilos.nombre}>Ceci Schaller</span>
      </Link>
      <nav aria-label="Principal" className={estilos.enlaces}>
        <Suspense fallback={<EnlacesPrincipales />}>
          <NavPrincipal />
        </Suspense>
      </nav>
    </header>
  )
}
