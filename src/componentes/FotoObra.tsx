import type { CSSProperties } from 'react'
import { altDeFoto, type Foto, type Obra } from '@/dominio/obra'
import estilos from './FotoObra.module.css'

interface Props {
  foto: Foto
  obra: Pick<Obra, 'titulo' | 'categoria'>
  /** Valor del atributo `sizes`: el ancho con que se muestra la foto en cada tamaño de pantalla. */
  tamanos: string
  /** Foto visible al abrir la página: se carga de inmediato y con prioridad. */
  prioridad?: boolean
  className?: string
}

/**
 * Foto de una obra en su proporción original. Las tres versiones ya están optimizadas y se
 * sirven directamente con `srcset`; `width` y `height` reservan el lugar antes de la carga.
 * `--proporcion` (ancho sobre alto) permite a la grilla acotar el alto de las fotos muy altas.
 */
export function FotoObra({ foto, obra, tamanos, prioridad = false, className }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente
    <img
      className={className ? `${estilos.foto} ${className}` : estilos.foto}
      src={foto.url960}
      srcSet={`${foto.url480} 480w, ${foto.url960} 960w, ${foto.url1800} 1800w`}
      sizes={tamanos}
      width={foto.ancho}
      height={foto.alto}
      alt={altDeFoto(foto, obra)}
      loading={prioridad ? 'eager' : 'lazy'}
      fetchPriority={prioridad ? 'high' : 'auto'}
      decoding="async"
      style={{ '--proporcion': foto.ancho / foto.alto } as CSSProperties}
    />
  )
}
