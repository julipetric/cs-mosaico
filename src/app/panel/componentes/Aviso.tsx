import Link from 'next/link'
import estilos from '../panel.module.css'
import type { AvisoAccion } from '../useAccion'

/** Mensaje de resultado. Con la sesión vencida ofrece el enlace para volver a entrar. */
export function Aviso({ aviso }: { aviso: AvisoAccion | null }) {
  if (!aviso) return null
  const clase =
    aviso.tipo === 'ok' ? `${estilos.aviso} ${estilos.avisoOk}` : `${estilos.aviso} ${estilos.avisoError}`
  return (
    <p className={clase} role={aviso.tipo === 'ok' ? 'status' : 'alert'}>
      {aviso.tipo === 'sesion' ? (
        <>
          Tu sesión venció. <Link href="/panel/ingresar">Entrá de nuevo.</Link>
        </>
      ) : (
        aviso.mensaje
      )}
    </p>
  )
}
