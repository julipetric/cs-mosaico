import Link from 'next/link'
import estilos from '../panel.module.css'

/**
 * Pantalla de una obra que no existe: lo más probable es que se haya eliminado desde otro
 * lado. Se devuelve desde la página, sin lanzar `notFound`, para no cortar la respuesta ya
 * iniciada.
 */
export function ObraNoEncontrada() {
  return (
    <>
      <h1>No encontré esa obra</h1>
      <p>Puede que ya se haya eliminado, o que el enlace esté incompleto.</p>
      <p style={{ marginTop: '1.25rem' }}>
        <Link href="/panel" className={`${estilos.boton} ${estilos.principal}`}>
          Volver a mis obras
        </Link>
      </p>
    </>
  )
}
