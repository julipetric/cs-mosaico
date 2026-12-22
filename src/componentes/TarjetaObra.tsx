import { ViewTransition } from 'react'
import Link from 'next/link'
import { textoPrecio, type Obra } from '@/dominio/obra'
import { Estado } from './Estado'
import { FotoObra } from './FotoObra'
import estilos from './TarjetaObra.module.css'

interface Props {
  obra: Obra
  /** Atributo `sizes` de la foto. */
  tamanos: string
  /** Para las primeras obras de la página, que se ven sin desplazarse. */
  prioridad?: boolean
}

/**
 * Obra en una grilla: foto con corte de tesela, título y estado. El precio aparece cuando está
 * cargado; "Consultar precio" queda para la ficha, donde está el botón para preguntarlo. La foto
 * comparte nombre de transición con la de la ficha: al abrir la obra, crece hasta su lugar.
 */
export function TarjetaObra({ obra, tamanos, prioridad = false }: Props) {
  const foto = obra.fotos[0]
  const precio = obra.precio === null ? null : textoPrecio(obra)
  return (
    <Link className={estilos.tarjeta} href={`/obras/${obra.slug}`}>
      {foto && (
        <ViewTransition name={`obra-${obra.slug}`} share="obra" default="none">
          <FotoObra
            className={estilos.foto}
            foto={foto}
            alt={foto.alt?.trim() ?? ''}
            tamanos={tamanos}
            prioridad={prioridad}
          />
        </ViewTransition>
      )}
      <div className={estilos.pie}>
        <h3 className={estilos.titulo}>{obra.titulo}</h3>
        <span className={estilos.datos}>
          <Estado obra={obra} />
          {precio && <span className={estilos.precio}>{precio}</span>}
        </span>
      </div>
    </Link>
  )
}
