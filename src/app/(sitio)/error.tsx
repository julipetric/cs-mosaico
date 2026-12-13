'use client'

import Link from 'next/link'
import estilos from './error.module.css'

/**
 * Pantalla de un fallo inesperado en el sitio público. No muestra detalles técnicos: la
 * persona puede reintentar la carga o volver al inicio.
 */
export default function Fallo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className={estilos.cuerpo} aria-labelledby="titulo-fallo">
      <h1 id="titulo-fallo">Algo no salió bien</h1>
      <p>No pude mostrarte esta página. Probá de nuevo en un momento.</p>
      <div className={estilos.acciones}>
        <button type="button" className={estilos.boton} onClick={() => retry()}>
          Probar de nuevo
        </button>
        <Link className={estilos.inicio} href="/">
          Ir al inicio
        </Link>
      </div>
    </section>
  )
}
