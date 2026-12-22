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
  cantidad: number
  href: string
  elegido: boolean
  /** Sin obras para el ambiente filtrado: el enlace lo deja de lado. */
  fuera?: boolean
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
  /** Con la fila fija, el alto que conserva la barra y si estaba en varios renglones. */
  const [reserva, setReserva] = useState<{ alto: number; renglones: boolean } | null>(null)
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
    const filtro = fila.current?.querySelector('a')
    if (!viendoTodas || !el || !filtro) return
    // Un solo renglón se fija al llegar arriba, sin que se note. Desplegada en varios, la fila entra
    // cuando la barra ya salió de la pantalla: así ninguna tesela a la vista cambia de lugar.
    const renglon = filtro.offsetHeight + 20
    const renglones = el.offsetHeight > renglon * 1.5
    const observador = new IntersectionObserver(
      ([entrada]) => {
        const paso = !entrada.isIntersecting && entrada.boundingClientRect.top < 0
        setReserva(paso ? { alto: entrada.boundingClientRect.height, renglones } : null)
      },
      { rootMargin: renglones ? '0px' : `-${renglon}px 0px 0px 0px` },
    )
    observador.observe(el)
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
    const desde = filtro.offsetLeft - el.scrollLeft
    const seVeEntero = desde >= BORDE && desde + filtro.offsetWidth <= el.clientWidth - BORDE
    if (seVeEntero) return
    el.scrollTo({ left: filtro.offsetLeft - (el.clientWidth - filtro.offsetWidth) / 2 })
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

  return (
    <nav
      ref={barra}
      className={viendoTodas ? estilos.barra : `${estilos.barra} ${estilos.pegada}`}
      style={fija ? { height: fija.alto } : undefined}
      aria-label="Categorías"
    >
      <div
        className={fija ? (fija.renglones ? `${estilos.fija} ${estilos.entra}` : estilos.fija) : undefined}
      >
        <ul ref={fila} className={clases.filter(Boolean).join(' ')}>
          {filtros.map(({ slug, nombre, cantidad, href, elegido, fuera, vidrio }) => (
            <li key={slug ?? ''}>
              <Link
                className={fuera ? `${estilos.filtro} ${estilos.fuera}` : estilos.filtro}
                style={vidrio}
                href={href}
                aria-current={elegido ? 'true' : slug && slug === senalada ? 'location' : undefined}
              >
                {slug && <span className={estilos.muestra} aria-hidden="true" />}
                {nombre} <span className={estilos.cuenta}>{cantidad}</span>
                <MarcaDeCarga className={estilos.cargando} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
