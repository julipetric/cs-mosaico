import type { CSSProperties, ReactNode } from 'react'
import type { Foto, Obra } from '@/dominio/obra'
import estilos from './GrillaObras.module.css'
import { TarjetaObra } from './TarjetaObra'

interface Props {
  obras: Obra[]
  /** Cuántas de las primeras obras se ven sin desplazarse: sus fotos se cargan con prioridad. */
  prioritarias?: number
  /** Pieza que completa la última fila, como el enlace al catálogo entero. */
  cierre?: ReactNode
}

/** Proporciones extremas que admite la grilla: más angosta, el título no entra bajo la foto. */
const PROPORCION_MINIMA = 0.6
const PROPORCION_MAXIMA = 2.2

function proporcionDe(foto: Foto | undefined): number {
  if (!foto) return 0.75
  const proporcion = foto.ancho / foto.alto
  return Math.min(PROPORCION_MAXIMA, Math.max(PROPORCION_MINIMA, Number(proporcion.toFixed(3))))
}

/** Ancho aproximado de la foto en pantalla: las filas miden unos 380 px de alto, o 62 vw en el celular. */
function tamanosDe(proporcion: number): string {
  return `(min-width: 48em) ${Math.round(proporcion * 380)}px, ${Math.min(100, Math.round(proporcion * 66))}vw`
}

/**
 * Obras en filas que llenan el ancho: las fotos de una fila comparten el alto y cada una ocupa un
 * ancho proporcional a su forma, como piezas que encajan. Sólo se recortan, y apenas, las fotos
 * que pasan las proporciones extremas. El orden del DOM es el orden visual, así que el teclado y
 * los lectores de pantalla recorren las obras como se ven.
 */
export function GrillaObras({ obras, prioritarias = 0, cierre }: Props) {
  return (
    <div className={estilos.contenedor}>
      <ul className={cierre ? `${estilos.grilla} ${estilos.conCierre}` : estilos.grilla}>
        {obras.map((obra, i) => {
          const proporcion = proporcionDe(obra.fotos[0])
          return (
            <li
              key={obra.id}
              className={estilos.celda}
              style={{ '--proporcion': proporcion } as CSSProperties}
            >
              <TarjetaObra
                obra={obra}
                tamanos={tamanosDe(proporcion)}
                prioridad={i < prioritarias}
              />
            </li>
          )
        })}
        {cierre && <li className={estilos.cierre}>{cierre}</li>}
      </ul>
    </div>
  )
}
