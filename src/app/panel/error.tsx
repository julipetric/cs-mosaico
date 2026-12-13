'use client'

import Link from 'next/link'
import estilos from './panel.module.css'

/**
 * Pantalla de un fallo inesperado en el panel. No muestra detalles técnicos: se puede
 * reintentar o volver a la lista de obras.
 */
export default function Fallo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className={estilos.contenido}>
      <h1>Algo no salió bien</h1>
      <p>No pude mostrar esta pantalla. Probá de nuevo.</p>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.25rem' }}>
        <button type="button" className={`${estilos.boton} ${estilos.principal}`} onClick={() => retry()}>
          Probar de nuevo
        </button>
        <Link href="/panel" className={estilos.boton}>
          Volver a mis obras
        </Link>
      </p>
    </main>
  )
}
