import { ViewTransition } from 'react'
import Link from 'next/link'
import { textoPrecio, type Obra } from '@/dominio/obra'
import { Estado } from './Estado'
import { FotoObra } from './FotoObra'
import { MarcaDeCarga } from './MarcaDeCarga'
import estilos from './TarjetaObra.module.css'

interface Props {
  obra: Obra
  /** Atributo `sizes` de la foto. */
  tamanos: string
  /** Para las primeras obras de la página, que se ven sin desplazarse. */
  prioridad?: boolean
  /** Nivel del título, uno más que el del encabezado que presenta la grilla. */
  nivel?: 2 | 3
}

/**
 * Obra en una grilla: foto con corte de tesela y título. El precio aparece cuando está cargado, y
 * el estado cuando la obra está disponible o vendida: por encargo es lo común, y repetirlo en cada
 * tarjeta taparía las excepciones. La ficha muestra siempre los dos datos. La foto comparte nombre
 * de transición con la de la ficha: al abrir la obra, crece hasta su lugar.
 */
export function TarjetaObra({ obra, tamanos, prioridad = false, nivel = 3 }: Props) {
  const Titulo = `h${nivel}` as const
  const foto = obra.fotos[0]
  const precio = obra.precio === null ? null : textoPrecio(obra)
  const conEstado = obra.estado !== 'por_encargo'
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
        <MarcaDeCarga className={estilos.cargando} />
        <Titulo className={estilos.titulo}>{obra.titulo}</Titulo>
        {conEstado && <Estado obra={obra} />}
        {precio && <span className={estilos.precio}>{precio}</span>}
      </div>
    </Link>
  )
}
