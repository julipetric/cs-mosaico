import type { Foto } from '@/dominio/obra'
import estilos from './FotoObra.module.css'

interface Props {
  foto: Foto
  /** Texto alternativo; vacío cuando el texto que acompaña a la foto ya dice lo mismo. */
  alt: string
  /** Valor del atributo `sizes`: el ancho con que se muestra la foto en cada tamaño de pantalla. */
  tamanos: string
  /** Foto visible al abrir la página: se carga de inmediato y con prioridad. */
  prioridad?: boolean
  className?: string
}

/**
 * Foto de una obra. Las tres versiones ya están optimizadas y se sirven directamente con
 * `srcset`; `width` y `height` reservan el lugar antes de la carga.
 */
export function FotoObra({ foto, alt, tamanos, prioridad = false, className }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente
    <img
      className={className ? `${estilos.foto} ${className}` : estilos.foto}
      src={foto.url960}
      srcSet={`${foto.url480} 480w, ${foto.url960} 960w, ${foto.url1800} 1800w`}
      sizes={tamanos}
      width={foto.ancho}
      height={foto.alto}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      fetchPriority={prioridad ? 'high' : 'auto'}
      decoding="async"
    />
  )
}
