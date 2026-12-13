import Link from 'next/link'
import { Corazon } from './Corazon'
import estilos from './Encabezado.module.css'

/** Encabezado del sitio: logo y accesos a las secciones del inicio y al catálogo. */
export function Encabezado() {
  return (
    <header className={estilos.encabezado}>
      <Link className={estilos.logo} href="/">
        <Corazon className={estilos.corazon} />
        <span className={estilos.nombre}>Ceci Schaller</span>
      </Link>
      <nav aria-label="Principal" className={estilos.enlaces}>
        <Link href="/obras">Obras</Link>
        <Link href="/#encargos">Encargos</Link>
        <Link href="/#ceci">Sobre mí</Link>
      </nav>
    </header>
  )
}
