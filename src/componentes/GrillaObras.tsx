import type { Obra } from '@/dominio/obra'
import estilos from './GrillaObras.module.css'
import { TarjetaObra } from './TarjetaObra'

interface Props {
  obras: Obra[]
  /** Cuántas de las primeras obras se ven sin desplazarse: sus fotos se cargan con prioridad. */
  prioritarias?: number
}

/**
 * Obras en filas, de izquierda a derecha: dos columnas en el celular y tres desde 48 em. El
 * orden del DOM es el orden visual, así que el teclado y los lectores de pantalla recorren las
 * obras como se ven. Cada fila alinea las fotos sobre una misma línea y los pies debajo.
 */
export function GrillaObras({ obras, prioritarias = 0 }: Props) {
  return (
    <div className={estilos.grilla}>
      {obras.map((obra, i) => (
        <TarjetaObra key={obra.id} obra={obra} prioridad={i < prioritarias} />
      ))}
    </div>
  )
}
