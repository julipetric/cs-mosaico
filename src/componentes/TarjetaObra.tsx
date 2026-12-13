import Link from 'next/link'
import { etiquetaEstado, textoPrecio, type Obra } from '@/dominio/obra'
import { FotoObra } from './FotoObra'
import estilos from './TarjetaObra.module.css'

interface Props {
  obra: Obra
  /** Atributo `sizes` de la foto; el valor por defecto sirve a la grilla de columnas del sitio. */
  tamanos?: string
  /** Para las primeras obras de la página, que se ven sin desplazarse. */
  prioridad?: boolean
}

const TAMANOS_GRILLA = '(min-width: 48em) 30vw, 46vw'

/** Obra en una grilla: foto en su proporción, título, categoría y estado con precio. */
export function TarjetaObra({ obra, tamanos = TAMANOS_GRILLA, prioridad = false }: Props) {
  const foto = obra.fotos[0]
  const precio = textoPrecio(obra)
  return (
    <Link className={estilos.tarjeta} href={`/obras/${obra.slug}`}>
      {foto && <FotoObra foto={foto} obra={obra} tamanos={tamanos} prioridad={prioridad} />}
      <span className={estilos.pie}>
        <strong className={estilos.titulo}>{obra.titulo}</strong>
        <span>{obra.categoria.nombre}</span>
        <span className={estilos.estado}>
          <span className={estilos.frase}>{etiquetaEstado(obra)}</span>
          {precio && (
            <>
              {' · '}
              <span className={estilos.frase}>{precio}</span>
            </>
          )}
        </span>
      </span>
    </Link>
  )
}
