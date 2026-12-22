import estilos from './FotoSitio.module.css'

/** Anchos generados por `scripts/fotos-sitio.ts`, en píxeles. */
const ANCHOS = [640, 960, 1280, 1800] as const

interface Props {
  /** Nombre de la foto en `public/sitio`: existen `<nombre>-<ancho>.avif` y `.webp` para cada ancho. */
  nombre: 'paloma' | 'ceci' | 'encargos'
  ancho: number
  alto: number
  alt: string
  tamanos: string
  prioridad?: boolean
  className?: string
}

/** Foto fija del sitio (portada, Ceci, encargos), ya recortada y optimizada; se sirve directamente. */
export function FotoSitio({
  nombre,
  ancho,
  alto,
  alt,
  tamanos,
  prioridad = false,
  className,
}: Props) {
  const srcSet = (extension: 'avif' | 'webp') =>
    ANCHOS.map((a) => `/sitio/${nombre}-${a}.${extension} ${a}w`).join(', ')

  return (
    // El `<picture>` no genera caja propia (ver `.picture`): el tamaño lo fija el `<img>`.
    <picture className={estilos.picture}>
      <source type="image/avif" srcSet={srcSet('avif')} sizes={tamanos} />
      <img
        className={className ? `${estilos.foto} ${className}` : estilos.foto}
        src={`/sitio/${nombre}-960.webp`}
        srcSet={srcSet('webp')}
        sizes={tamanos}
        width={ancho}
        height={alto}
        alt={alt}
        loading={prioridad ? 'eager' : 'lazy'}
        fetchPriority={prioridad ? 'high' : 'auto'}
        decoding="async"
      />
    </picture>
  )
}
