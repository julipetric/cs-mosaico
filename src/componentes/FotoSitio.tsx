import estilos from './FotoSitio.module.css'

interface Props {
  /** Nombre de la foto en `public/sitio`: existen `<nombre>-960.webp` y `<nombre>-1800.webp`. */
  nombre: 'paloma' | 'ceci' | 'encargos'
  ancho: number
  alto: number
  alt: string
  tamanos: string
  prioridad?: boolean
  className?: string
}

/** Foto fija del sitio (portada, Ceci, encargos), ya recortada y optimizada. */
export function FotoSitio({
  nombre,
  ancho,
  alto,
  alt,
  tamanos,
  prioridad = false,
  className,
}: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas; pasarlas por next/image consumiría la cuota de optimización
    <img
      className={className ? `${estilos.foto} ${className}` : estilos.foto}
      src={`/sitio/${nombre}-960.webp`}
      srcSet={`/sitio/${nombre}-960.webp 960w, /sitio/${nombre}-1800.webp 1800w`}
      sizes={tamanos}
      width={ancho}
      height={alto}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      fetchPriority={prioridad ? 'high' : 'auto'}
      decoding="async"
    />
  )
}
