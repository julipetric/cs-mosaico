import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import estilos from '../panel.module.css'
import { exigirIngreso } from '../guardia'
import { salir } from '../acciones'

async function ConSesion({ children }: { children: ReactNode }) {
  await exigirIngreso()
  return <>{children}</>
}

/** Marco de las pantallas privadas: exige la sesión en el servidor y ofrece salir. */
export default function PrivadoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={estilos.cabecera}>
        <p className={estilos.marca}>Panel</p>
        <nav className={estilos.navegacion} aria-label="Panel">
          <Link className={estilos.enlace} href="/panel/categorias">
            Categorías
          </Link>
          <a className={estilos.enlace} href="/" target="_blank" rel="noopener">
            Ver la página
            <span className={estilos.soloLector}> (se abre en otra pestaña)</span>
          </a>
          <form action={salir}>
            <button type="submit" className={estilos.enlace}>
              Salir
            </button>
          </form>
        </nav>
      </header>
      <main className={estilos.contenido}>
        <Suspense fallback={<p role="status">Cargando…</p>}>
          <ConSesion>{children}</ConSesion>
        </Suspense>
      </main>
    </>
  )
}
