import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { Categoria } from '@/dominio/obra'
import type { PortadaDeCategoria } from '@/dominio/portadas'
import { armarMosaico, repartirEnFilas } from './mosaico'
import { vidrioDe } from './vidrios'
import estilos from './MosaicoCategorias.module.css'

const COLUMNAS_CELULAR = 2
const COLUMNAS_ESCRITORIO = 3

/** Ata las palabras muy cortas a la siguiente, para que un renglón no termine en "de" o en "y". */
function atarPalabrasCortas(texto: string): string {
  return texto.replace(/ (\S{1,2}) /g, ' $1\u00a0')
}

interface Props {
  portadas: PortadaDeCategoria[]
  /** Todas las categorías del catálogo: de su orden sale el color de cada una. */
  categorias: Categoria[]
}

/**
 * Accesos a las categorías como un mosaico de piezas cortadas a mano: cada una es una foto de una
 * obra de la categoría con su nombre sobre una tesela de color. Hay una composición de dos
 * columnas para el celular y otra de tres para pantallas más anchas, y las dos se adaptan a la
 * cantidad de categorías que haya.
 */
export function MosaicoCategorias({ portadas, categorias }: Props) {
  const angosto = armarMosaico(portadas.length, COLUMNAS_CELULAR)
  const ancho = armarMosaico(portadas.length, COLUMNAS_ESCRITORIO)

  return (
    <nav aria-label="Categorías">
      <ul
        className={estilos.mosaico}
        style={
          {
            '--filas-angosto': repartirEnFilas(portadas.length, COLUMNAS_CELULAR).length,
            '--filas-ancho': repartirEnFilas(portadas.length, COLUMNAS_ESCRITORIO).length,
          } as CSSProperties
        }
      >
        {portadas.map(({ categoria, foto }, i) => {
          const a = angosto[i]
          const b = ancho[i]
          return (
            <li
              key={categoria.id}
              className={estilos.lugar}
              style={
                {
                  '--x-a': `${a.izquierda}%`,
                  '--y-a': `${a.arriba}%`,
                  '--w-a': `${a.ancho}%`,
                  '--h-a': `${a.alto}%`,
                  '--corte-a': a.corte,
                  '--apoyo-a': `${a.apoyo}%`,
                  '--x-b': `${b.izquierda}%`,
                  '--y-b': `${b.arriba}%`,
                  '--w-b': `${b.ancho}%`,
                  '--h-b': `${b.alto}%`,
                  '--corte-b': b.corte,
                  '--apoyo-b': `${b.apoyo}%`,
                } as CSSProperties
              }
            >
              <Link className={estilos.pieza} href={`/obras?categoria=${categoria.slug}`}>
                <span className={estilos.corte}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente */}
                  <img
                    className={estilos.foto}
                    src={foto.url960}
                    srcSet={`${foto.url480} 480w, ${foto.url960} 960w`}
                    sizes="(min-width: 48em) 36vw, 56vw"
                    width={foto.ancho}
                    height={foto.alto}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className={estilos.nombre} style={vidrioDe(categoria, categorias)}>
                  {atarPalabrasCortas(categoria.nombre)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
