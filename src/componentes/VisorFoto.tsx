'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { altDeFoto, type Foto, type Obra } from '@/dominio/obra'
import estilos from './VisorFoto.module.css'

interface Props {
  fotos: Foto[]
  obra: Pick<Obra, 'titulo' | 'categoria'>
  /** Foto con la que se abre el visor. */
  inicial: number
  /** Recibe la última foto que se vio. */
  onCerrar: (indice: number) => void
}

/** Punto de la foto, en fracciones de su tamaño, y lugar de la pantalla donde tiene que quedar. */
interface Ancla {
  fx: number
  fy: number
  x: number
  y: number
}

/** Recorrido del mouse, en píxeles, a partir del cual un clic pasa a ser un arrastre. */
const UMBRAL_ARRASTRE = 6

/** Recorrido del dedo, en píxeles, a partir del cual se cambia de foto. */
const UMBRAL_CAMBIO = 56

/**
 * Visor a pantalla completa, sobre el elemento nativo `<dialog>`: el navegador deja la página de
 * fondo inerte, cierra con Escape y devuelve el foco a la foto que lo abrió.
 *
 * La foto se ve entera; al tocarla se acerca y el punto tocado queda bajo el dedo o el puntero.
 * De cerca se recorre con el desplazamiento nativo (dedo, rueda, trackpad, flechas) o
 * arrastrando con el mouse. Con varias fotos, deslizar el dedo de costado sobre la foto entera
 * pasa a la siguiente o a la anterior. Los tamaños se calculan en la hoja de estilos.
 *
 * Mientras está abierto tiene su propia entrada en el historial: el Atrás del navegador, o el gesto
 * del celular, cierra el visor y deja a la vista la ficha.
 */
export function VisorFoto({ fotos, obra, inicial, onCerrar }: Props) {
  const [indice, setIndice] = useState(inicial)
  const [cerca, setCerca] = useState(false)
  const [arrastrando, setArrastrando] = useState(false)
  const [pellizcada, setPellizcada] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)
  const botonCerrar = useRef<HTMLButtonElement>(null)
  const lienzo = useRef<HTMLDivElement>(null)
  const imagen = useRef<HTMLImageElement>(null)
  const ancla = useRef<Ancla | null>(null)
  const arrastre = useRef<{ x: number; y: number; izquierda: number; arriba: number } | null>(null)
  const huboArrastre = useRef(false)
  const deslizamiento = useRef<number | null>(null)

  const total = fotos.length
  const foto = fotos[indice]
  const alt = altDeFoto(foto, obra, { numero: indice + 1, total })

  useEffect(() => {
    const el = dialogo.current
    if (!el) return
    if (!el.open) el.showModal()
    botonCerrar.current?.focus()
    const { history } = window
    if (!history.state?.visor) history.pushState({ ...history.state, visor: true }, '')
    const alRetroceder = () => {
      if (!history.state?.visor) el.close()
    }
    window.addEventListener('popstate', alRetroceder)
    return () => {
      window.removeEventListener('popstate', alRetroceder)
      // Una página oculta conserva su árbol: sin cerrar, el diálogo seguiría siendo modal.
      el.close()
    }
  }, [])

  // Con la página ampliada con dos dedos, el dedo recorre la pantalla y no cambia de foto.
  useEffect(() => {
    const ventana = window.visualViewport
    if (!ventana) return
    const medir = () => setPellizcada(ventana.scale > 1.01)
    ventana.addEventListener('resize', medir)
    return () => ventana.removeEventListener('resize', medir)
  }, [])

  useLayoutEffect(() => {
    const punto = ancla.current
    const contenedor = lienzo.current
    const img = imagen.current
    ancla.current = null
    if (!cerca || !punto || !contenedor || !img) return
    const caja = img.getBoundingClientRect()
    contenedor.scrollLeft += caja.left + punto.fx * caja.width - punto.x
    contenedor.scrollTop += caja.top + punto.fy * caja.height - punto.y
  }, [cerca])

  function cerrar() {
    dialogo.current?.close()
  }

  function mostrar(destino: number) {
    if (destino < 0 || destino >= total || destino === indice) return
    setCerca(false)
    setIndice(destino)
  }

  function alternar(e: MouseEvent<HTMLButtonElement>) {
    if (e.detail > 0 && huboArrastre.current) return
    const contenedor = lienzo.current
    const img = imagen.current
    if (!cerca && contenedor && img) {
      const caja = img.getBoundingClientRect()
      const marco = contenedor.getBoundingClientRect()
      // Un clic sin `detail` viene del teclado: se acerca al centro.
      ancla.current =
        e.detail === 0
          ? { fx: 0.5, fy: 0.5, x: marco.left + marco.width / 2, y: marco.top + marco.height / 2 }
          : {
              fx: (e.clientX - caja.left) / caja.width,
              fy: (e.clientY - caja.top) / caja.height,
              x: e.clientX,
              y: e.clientY,
            }
    }
    setCerca(!cerca)
  }

  function alTocarElFondo(e: MouseEvent<HTMLElement>) {
    if (e.target !== e.currentTarget || cerca || huboArrastre.current) return
    cerrar()
  }

  function alTeclear(e: KeyboardEvent<HTMLDialogElement>) {
    if (total < 2 || cerca || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    mostrar(indice + (e.key === 'ArrowRight' ? 1 : -1))
  }

  // De cerca el dedo se desplaza de forma nativa; el arrastre propio es del mouse.
  function alApretar(e: PointerEvent<HTMLDivElement>) {
    huboArrastre.current = false
    if (e.pointerType === 'touch' && e.isPrimary && total > 1 && !cerca && !pellizcada) {
      deslizamiento.current = e.clientX
      return
    }
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const { scrollLeft, scrollTop } = e.currentTarget
    arrastre.current = { x: e.clientX, y: e.clientY, izquierda: scrollLeft, arriba: scrollTop }
  }

  function alMover(e: PointerEvent<HTMLDivElement>) {
    if (deslizamiento.current !== null) {
      const dx = e.clientX - deslizamiento.current
      if (Math.abs(dx) > UMBRAL_ARRASTRE) huboArrastre.current = true
      // En los extremos la foto acompaña menos al dedo: no hay otra de ese lado.
      const sinSalida = dx > 0 ? indice === 0 : indice === total - 1
      if (imagen.current) imagen.current.style.translate = `${sinSalida ? dx / 4 : dx}px`
      return
    }
    const origen = arrastre.current
    if (!origen) return
    if (e.buttons === 0) return alSoltar()
    const dx = e.clientX - origen.x
    const dy = e.clientY - origen.y
    if (!huboArrastre.current) {
      if (Math.hypot(dx, dy) <= UMBRAL_ARRASTRE) return
      huboArrastre.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setArrastrando(cerca)
    }
    e.currentTarget.scrollLeft = origen.izquierda - dx
    e.currentTarget.scrollTop = origen.arriba - dy
  }

  function alSoltar(e?: PointerEvent<HTMLDivElement>) {
    const desde = deslizamiento.current
    deslizamiento.current = null
    if (desde !== null && imagen.current) {
      imagen.current.style.translate = ''
      const dx = (e?.clientX ?? desde) - desde
      if (e?.type === 'pointerup' && Math.abs(dx) > UMBRAL_CAMBIO) {
        mostrar(indice + (dx < 0 ? 1 : -1))
      }
    }
    arrastre.current = null
    setArrastrando(false)
  }

  const clases = [
    estilos.lienzo,
    cerca && estilos.cerca,
    arrastrando && estilos.arrastrando,
    total > 1 && !cerca && !pellizcada && estilos.deslizable,
  ]

  return (
    <dialog
      ref={dialogo}
      className={estilos.visor}
      aria-label={`Foto ampliada de ${obra.titulo}`}
      onKeyDown={alTeclear}
      onClick={alTocarElFondo}
      onClose={(e) => {
        // El evento llega diferido: si el diálogo volvió a abrirse, no hay nada que cerrar.
        if (e.currentTarget.open) return
        // Cerrado con el botón o con Escape, la entrada del visor sigue puesta y se retira.
        if (window.history.state?.visor) window.history.back()
        onCerrar(indice)
      }}
    >
      <div className={estilos.barra}>
        {/* El botón de la foto ya lo dice a los lectores de pantalla. */}
        <p className={estilos.ayuda} aria-hidden="true">
          <span className={estilos.dedo}>Tocá</span>
          <span className={estilos.raton}>Hacé clic en</span> la foto para{' '}
          {cerca ? 'verla entera' : 'acercarla'}
        </p>
        <button ref={botonCerrar} type="button" className={estilos.boton} onClick={cerrar}>
          Cerrar
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div
        ref={lienzo}
        className={clases.filter(Boolean).join(' ')}
        // Sólo de cerca hay algo que recorrer: entera, el teclado va directo a la foto.
        tabIndex={cerca ? 0 : -1}
        role="group"
        aria-label="Foto, de cerca se recorre con las flechas"
        onClick={alTocarElFondo}
        onPointerDown={alApretar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        <button
          type="button"
          className={estilos.foto}
          aria-label={cerca ? `Ver entera: ${alt}` : `Acercar: ${alt}`}
          onClick={alternar}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente */}
          <img
            key={foto.id}
            ref={imagen}
            src={foto.url960}
            srcSet={`${foto.url960} 960w, ${foto.url1800} 1800w`}
            sizes="100vw"
            width={foto.ancho}
            height={foto.alto}
            alt={alt}
            draggable={false}
            style={
              {
                '--proporcion': foto.ancho / foto.alto,
                '--ancho-original': `${foto.ancho}px`,
              } as CSSProperties
            }
          />
        </button>
      </div>

      {total > 1 && (
        <div className={estilos.pie}>
          <button
            type="button"
            className={estilos.boton}
            aria-label="Foto anterior"
            aria-disabled={indice === 0}
            onClick={() => mostrar(indice - 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M20 12H5m6-6-6 6 6 6" />
            </svg>
          </button>
          <p className={estilos.posicion} role="status">
            Foto {indice + 1} de {total}
          </p>
          <button
            type="button"
            className={estilos.boton}
            aria-label="Foto siguiente"
            aria-disabled={indice === total - 1}
            onClick={() => mostrar(indice + 1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </dialog>
  )
}
