'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { MarcaDeCarga } from '@/componentes/MarcaDeCarga'
import estilos from './obras.module.css'
import { useLugarDelCatalogo } from './useLugarDelCatalogo'

interface Filtro {
  /** Slug de la categoría; sin él, el filtro es "Todas". */
  slug?: string
  nombre: string
  /** Sin ella, la categoría no tiene obras para el ambiente filtrado. */
  cantidad?: number
  href: string
  elegido: boolean
  /** Variables con el vidrio de la categoría. */
  vidrio?: CSSProperties
}

/** Altura de la pantalla, cerca de arriba, que decide qué sección se está mirando. */
const LINEA = 0.225
const FRANJA = '-22% 0px -77% 0px'

/** Ancho, en píxeles, del desvanecido de los bordes. */
const BORDE = 36

/**
 * Categorías del catálogo. Con todas las obras a la vista empiezan desplegadas, en los renglones que
 * hagan falta; al pasarlas quedan fijas arriba, en una fila que señala la sección que se está
 * recorriendo. El filtro elegido, o el de esa sección, se centra en la fila si no se ve entero. Los
 * bordes se desvanecen sólo del lado que tiene más opciones para deslizar.
 */
export function FilaFiltros({ filtros, direccion }: { filtros: Filtro[]; direccion: string }) {
  useLugarDelCatalogo(direccion)
  const barra = useRef<HTMLElement>(null)
  const fila = useRef<HTMLUListElement>(null)
  const final = useRef<HTMLDivElement>(null)
  /** Con la fila fija, el alto que conserva la barra y el de un renglón, en píxeles. */
  const [reserva, setReserva] = useState<{ alto: number; renglon: number } | null>(null)
  const [seccion, setSeccion] = useState<string | null>(null)
  const [sigue, setSigue] = useState({ antes: false, despues: true })
  const viendoTodas = filtros.some((f) => f.slug === undefined && f.elegido)
  const elegido = filtros.find((f) => f.elegido)?.slug
  const secciones = filtros.map((f) => f.slug ?? '').join(' ')

  /*
   * El catálogo llega después que el marco de la página: cuando el router busca la sección del ancla
   * todavía no existe, y deja la página arriba. El ancla sólo sirve para llegar: se quita de la
   * dirección, así el Atrás desde una ficha restaura el lugar que se estaba mirando.
   */
  useEffect(() => {
    const { hash, pathname, search } = window.location
    const destino = hash ? document.getElementById(hash.slice(1)) : null
    if (!destino?.dataset.grupo) return
    if (window.scrollY === 0) destino.scrollIntoView()
    window.history.replaceState(null, '', pathname + search)
  }, [])

  useEffect(() => {
    if (!viendoTodas) return
    const grupos = [...document.querySelectorAll<HTMLElement>('[data-grupo]')]
    // Un salto puede pasar por encima de las secciones sin tocarlas: se mira dónde quedó cada una.
    const observador = new IntersectionObserver(
      () => {
        const linea = window.innerHeight * LINEA
        const actual = grupos.find((grupo) => {
          const { top, bottom } = grupo.getBoundingClientRect()
          return top <= linea && bottom > linea
        })
        setSeccion(actual?.dataset.grupo ?? null)
      },
      { rootMargin: FRANJA },
    )
    grupos.forEach((grupo) => observador.observe(grupo))
    return () => observador.disconnect()
  }, [viendoTodas, secciones])

  useEffect(() => {
    const el = barra.current
    const marca = final.current
    const filtro = fila.current?.querySelector('a')
    if (!viendoTodas || !el || !marca || !filtro) return
    // Un solo renglón se fija al llegar arriba, sin que se note. Desplegada en varios, la fila entra
    // cuando la barra ya salió de la pantalla: así ninguna tesela a la vista cambia de lugar.
    const renglon = filtro.offsetHeight + 20
    const tope = el.offsetHeight > renglon * 1.5 ? 0 : renglon
    const observador = new IntersectionObserver(
      ([entrada]) => {
        const paso = !entrada.isIntersecting && entrada.boundingClientRect.top < tope
        setReserva(paso ? { alto: el.getBoundingClientRect().height, renglon } : null)
      },
      { rootMargin: `-${tope}px 0px 0px 0px` },
    )
    observador.observe(marca)
    return () => {
      observador.disconnect()
      setReserva(null)
    }
  }, [viendoTodas])

  const senalada = viendoTodas ? seccion : null
  const fija = viendoTodas ? reserva : null

  useEffect(() => {
    const el = fila.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const filtro = el.querySelector<HTMLElement>(
      `[aria-current="${viendoTodas ? 'location' : 'true'}"]`,
    )
    if (!filtro) {
      el.scrollTo({ left: 0 })
      return
    }
    // "Todas" queda a la vista al comienzo de la fila: las demás se acomodan a continuación.
    const primero = el.firstElementChild as HTMLElement
    const tapado =
      getComputedStyle(primero).position === 'sticky'
        ? parseFloat(getComputedStyle(el).paddingLeft) + primero.offsetWidth
        : 0
    const desde = filtro.offsetLeft - el.scrollLeft
    const seVeEntero =
      desde >= tapado + BORDE && desde + filtro.offsetWidth <= el.clientWidth - BORDE
    if (seVeEntero) return
    const libre = el.clientWidth - tapado
    el.scrollTo({ left: filtro.offsetLeft - tapado - (libre - filtro.offsetWidth) / 2 })
  }, [senalada, viendoTodas, elegido, reserva])

  useEffect(() => {
    const el = fila.current
    if (!el) return
    const medir = () => {
      const antes = el.scrollLeft > 4
      const despues = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
      setSigue((s) => (s.antes === antes && s.despues === despues ? s : { antes, despues }))
    }
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    el.addEventListener('scroll', medir, { passive: true })
    return () => {
      observador.disconnect()
      el.removeEventListener('scroll', medir)
    }
  }, [secciones])

  const clases = [
    estilos.fila,
    viendoTodas && !fija && estilos.desplegada,
    sigue.antes && estilos.sigueAntes,
    sigue.despues && estilos.sigueDespues,
  ]

  const varios = fija !== null && fija.alto > fija.renglon * 1.5
  const clasesBarra = [
    estilos.barra,
    !viendoTodas && estilos.pegada,
    fija && estilos.fija,
    varios && estilos.entra,
  ]

  return (
    <>
      <nav
        ref={barra}
        className={clasesBarra.filter(Boolean).join(' ')}
        style={
          fija
            ? ({ '--alto': `${fija.alto}px`, '--renglon': `${fija.renglon}px` } as CSSProperties)
            : undefined
        }
        aria-label="Categorías"
      >
        <ul ref={fila} className={clases.filter(Boolean).join(' ')}>
          {filtros.map(({ slug, nombre, cantidad, href, elegido, vidrio }) => (
            <li key={slug ?? ''}>
              <Link
                className={
                  cantidad === undefined ? `${estilos.filtro} ${estilos.fuera}` : estilos.filtro
                }
                style={vidrio}
                href={href}
                aria-current={elegido ? 'true' : slug && slug === senalada ? 'location' : undefined}
              >
                {slug && <span className={estilos.muestra} aria-hidden="true" />}
                {nombre}
                {cantidad !== undefined && (
                  <>
                    {' '}
                    <span className={estilos.cuenta}>{cantidad}</span>
                  </>
                )}
                <MarcaDeCarga className={estilos.cargando} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {/* Señala dónde termina la barra en la página, esté fija o no. */}
      <div ref={final} aria-hidden="true" />
    </>
  )
}
