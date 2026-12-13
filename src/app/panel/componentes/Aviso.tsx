import Link from 'next/link'
import estilos from '../panel.module.css'
import type { AvisoAccion } from '../useAccion'

interface Props {
  aviso: AvisoAccion | null
  /** Con la sesión vencida, el enlace al ingreso se abre en otra pestaña para no perder lo escrito. */
  nuevaPestana?: boolean
  /** El contenedor ya es una región en vivo: el aviso no repite el rol. */
  enRegion?: boolean
}

/** Mensaje de resultado. Con la sesión vencida ofrece el enlace para volver a entrar. */
export function Aviso({ aviso, nuevaPestana = false, enRegion = false }: Props) {
  if (!aviso) return null
  const clase =
    aviso.tipo === 'ok' ? `${estilos.aviso} ${estilos.avisoOk}` : `${estilos.aviso} ${estilos.avisoError}`
  const rol = enRegion ? undefined : aviso.tipo === 'ok' ? 'status' : 'alert'
  return (
    <p className={clase} role={rol}>
      {aviso.tipo === 'sesion' ? (
        nuevaPestana ? (
          <>
            Tu sesión venció.{' '}
            <a href="/panel/ingresar" target="_blank" rel="noopener">
              Entrá de nuevo en otra pestaña
            </a>{' '}
            y volvé a guardar.
          </>
        ) : (
          <>
            Tu sesión venció. <Link href="/panel/ingresar">Entrá de nuevo.</Link>
          </>
        )
      ) : (
        aviso.mensaje
      )}
    </p>
  )
}
