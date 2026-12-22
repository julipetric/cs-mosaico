import type { CSSProperties, ReactNode } from 'react'
import type { Foto, Obra } from '@/dominio/obra'
import { anchosDeFotos, densidadDeFilas, TRAMOS } from './filas'
import estilos from './GrillaObras.module.css'
import { TarjetaObra } from './TarjetaObra'

interface Props {
  obras: Obra[]
  /** Cuántas de las primeras obras se ven sin desplazarse: sus fotos se cargan con prioridad. */
  prioritarias?: number
  /** Pieza que completa la última fila, como el enlace al catálogo entero. */
  cierre?: ReactNode
  /** Nivel de los títulos de las obras. */
  nivel?: 2 | 3
}

/** Proporciones extremas que admite la grilla: más angosta, el título no entra bajo la foto. */
const PROPORCION_MINIMA = 0.6
const PROPORCION_MAXIMA = 2.2

function proporcionDe(foto: Foto | undefined): number {
  if (!foto) return 0.75
  const proporcion = foto.ancho / foto.alto
  return Math.min(PROPORCION_MAXIMA, Math.max(PROPORCION_MINIMA, Number(proporcion.toFixed(3))))
}

/** Ancho máximo de la grilla, en píxeles: el del contenido menos sus márgenes. */
const ANCHO_MAXIMO = 1360

/**
 * Obras en filas que llenan el ancho: las fotos de una fila comparten el alto y cada una ocupa un
 * ancho proporcional a su forma, como piezas que encajan. Sólo se recortan, y apenas, las fotos
 * que pasan las proporciones extremas. El orden del DOM es el orden visual, así que el teclado y
 * los lectores de pantalla recorren las obras como se ven.
 */
export function GrillaObras({ obras, prioritarias = 0, cierre, nivel }: Props) {
  const proporciones = obras.map((obra) => proporcionDe(obra.fotos[0]))
  const densidad = (tramo: keyof typeof TRAMOS) =>
    densidadDeFilas(proporciones, TRAMOS[tramo], Boolean(cierre))
  const densidades = {
    celular: densidad('celular'),
    tableta: densidad('tableta'),
    portatil: densidad('portatil'),
    escritorio: densidad('escritorio'),
  }
  const anchos = (tramo: keyof typeof TRAMOS) =>
    anchosDeFotos(proporciones, TRAMOS[tramo], densidades[tramo], Boolean(cierre))
  const fracciones = {
    celular: anchos('celular'),
    tableta: anchos('tableta'),
    portatil: anchos('portatil'),
    escritorio: anchos('escritorio'),
  }
  /** Atributo `sizes`: el ancho con que la grilla muestra la foto en cada tramo de pantalla. */
  const tamanos = (i: number) =>
    [
      `(min-width: 80em) min(${Math.round(fracciones.escritorio[i] * 95)}vw, ${Math.round(fracciones.escritorio[i] * ANCHO_MAXIMO)}px)`,
      `(min-width: 64em) ${Math.round(fracciones.portatil[i] * 93)}vw`,
      `(min-width: 48em) ${Math.round(fracciones.tableta[i] * 92)}vw`,
      `${Math.round(fracciones.celular[i] * 90)}vw`,
    ].join(', ')
  // La pieza de cierre deja debajo el lugar que ocupan los datos de la obra que tiene al lado.
  const ultima = obras[obras.length - 1]
  const conDato = ultima && (ultima.precio !== null || ultima.estado !== 'por_encargo')

  return (
    <div className={estilos.contenedor}>
      <ul
        className={cierre ? `${estilos.grilla} ${estilos.conCierre}` : estilos.grilla}
        style={
          {
            '--celular': densidades.celular,
            '--tableta': densidades.tableta,
            '--portatil': densidades.portatil,
            '--escritorio': densidades.escritorio,
          } as CSSProperties
        }
      >
        {obras.map((obra, i) => {
          const proporcion = proporciones[i]
          return (
            <li
              key={obra.id}
              className={estilos.celda}
              style={{ '--proporcion': proporcion } as CSSProperties}
            >
              <TarjetaObra
                obra={obra}
                tamanos={tamanos(i)}
                prioridad={i < prioritarias}
                nivel={nivel}
              />
            </li>
          )
        })}
        {cierre && (
          <li className={conDato ? `${estilos.cierre} ${estilos.cierreConDato}` : estilos.cierre}>
            {cierre}
          </li>
        )}
      </ul>
    </div>
  )
}
