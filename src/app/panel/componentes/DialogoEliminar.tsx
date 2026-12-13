'use client'

import { borrarObra, guardarVisible } from '../acciones'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import { Dialogo } from './Dialogo'
import propios from './DialogoPrecio.module.css'

interface Props {
  obra: { id: string; titulo: string; visible: boolean }
  abierto: boolean
  onCerrar: () => void
  /** Se llama cuando la obra ya quedó eliminada. */
  onEliminada: () => void
  /** Se llama cuando la obra ya quedó oculta desde el diálogo. */
  onOcultada?: () => void
}

function Contenido({ obra, onCerrar, onEliminada, onOcultada }: Omit<Props, 'abierto'>) {
  const { pendiente, aviso, ejecutar } = useAccion()

  return (
    <>
      <p>
        Vas a eliminar «<strong>{obra.titulo}</strong>». Es definitivo: se borra la obra y también sus
        fotos, y no se puede deshacer.
      </p>
      {obra.visible && (
        <p className={estilos.ayuda}>
          Si sólo querés que no se vea en la página, ocultala: queda guardada y la podés mostrar
          cuando quieras.
        </p>
      )}
      <div className={propios.mensaje}>
        <Aviso aviso={aviso} />
      </div>
      <div className={propios.acciones}>
        {obra.visible && (
          <button
            type="button"
            className={`${estilos.boton} ${estilos.principal}`}
            disabled={pendiente}
            onClick={() =>
              ejecutar(
                () => guardarVisible(obra.id, false),
                (r) => {
                  if (r.ok) {
                    onOcultada?.()
                    onCerrar()
                  }
                },
              )
            }
          >
            Ocultar
          </button>
        )}
        <button type="button" className={estilos.boton} onClick={onCerrar} data-enfocar>
          Cancelar
        </button>
        <button
          type="button"
          className={`${estilos.boton} ${estilos.peligro}`}
          disabled={pendiente}
          onClick={() =>
            ejecutar(
              () => borrarObra(obra.id),
              (r) => {
                if (r.ok) onEliminada()
              },
            )
          }
        >
          {pendiente ? 'Eliminando…' : 'Eliminar para siempre'}
        </button>
      </div>
    </>
  )
}

/** Confirmación de eliminar. El foco arranca en «Cancelar». */
export function DialogoEliminar({ abierto, ...resto }: Props) {
  return (
    <Dialogo abierto={abierto} onCerrar={resto.onCerrar} titulo="¿Eliminar esta obra?">
      <Contenido {...resto} />
    </Dialogo>
  )
}
