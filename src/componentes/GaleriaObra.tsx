'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { altDeFoto, type Foto, type Obra } from '@/dominio/obra'
import estilos from './GaleriaObra.module.css'
import { VisorFoto } from './VisorFoto'

interface Props {
  fotos: Foto[]
  obra: Pick<Obra, 'titulo' | 'categoria' | 'slug'>
}

/** Ancho con que se muestra la foto principal: la mitad escritorio y todo el ancho en el celular. */
const TAMANOS = '(min-width: 64em) 58vw, 100vw'

/**
 * Fotos de la ficha. Cada una se muestra entera, en su proporción, dentro del alto de la
 * pantalla. Con varias, las fotos forman una tira horizontal con anclaje por foto (se desliza
 * con el dedo o el trackpad), que toma el alto de la foto que se ve, y debajo van las
 * miniaturas como botones. Las flechas, Inicio y Fin del teclado cambian de foto y la posición
 * se anuncia como "Foto 2 de 3". Tocar una foto la abre en el visor a pantalla completa, y al
 * cerrarlo la tira queda en la última que se vio.
 * Sin JavaScript la tira queda como una columna con todas las fotos a la vista.
 */
export function GaleriaObra({ fotos, obra }: Props) {
  const [activa, setActiva] = useState(0)
  const [alto, setAlto] = useState<number | null>(null)
  const [enVisor, setEnVisor] = useState<number | null>(null)
  const tira = useRef<HTMLUListElement>(null)
  const miniaturas = useRef<HTMLDivElement>(null)
  const total = fotos.length

  // La foto activa sigue a la tira cuando se desliza o se navega con el teclado.
  useEffect(() => {
    const el = tira.current
    if (!el || total < 2) return
    const alDeslizar = () => {
      setActiva(Math.min(total - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))))
    }
    el.addEventListener('scroll', alDeslizar, { passive: true })
    return () => el.removeEventListener('scroll', alDeslizar)
  }, [total])

  // La tira mide lo que la foto activa: las miniaturas quedan pegadas a la foto que se ve,
  // sin el aire que dejarían las hermanas más altas. Sólo cambia al cambiar de foto o de
  // tamaño de pantalla, no durante el deslizamiento.
  useLayoutEffect(() => {
    const diapositiva = tira.current?.children[activa] as HTMLElement | undefined
    if (!diapositiva || total < 2) return
    const medir = () => setAlto(diapositiva.offsetHeight)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(diapositiva)
    return () => observador.disconnect()
  }, [activa, total])

  // La miniatura de la foto activa se mantiene a la vista dentro de su fila.
  useEffect(() => {
    const fila = miniaturas.current
    const boton = fila?.children[activa] as HTMLElement | undefined
    if (!fila || !boton || fila.scrollWidth <= fila.clientWidth) return
    fila.scrollTo({ left: boton.offsetLeft - (fila.clientWidth - boton.offsetWidth) / 2 })
  }, [activa])

  if (total === 0) return null

  function ir(indice: number, behavior?: ScrollBehavior) {
    const el = tira.current
    if (!el) return
    const destino = Math.min(total - 1, Math.max(0, indice))
    el.scrollTo({ left: destino * el.clientWidth, behavior })
    setActiva(destino)
  }

  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    if (total < 2 || e.altKey || e.ctrlKey || e.metaKey) return
    const destinos: Record<string, number> = {
      ArrowRight: activa + 1,
      ArrowLeft: activa - 1,
      Home: 0,
      End: total - 1,
    }
    if (!(e.key in destinos)) return
    e.preventDefault()
    ir(destinos[e.key])
  }

  const varias = total > 1

  function alCerrarVisor(indice: number) {
    setEnVisor(null)
    if (varias) ir(indice, 'instant')
  }

  const imagen = (foto: Foto, i: number) => (
    // eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente
    <img
      className={estilos.foto}
      src={foto.url960}
      srcSet={`${foto.url480} 480w, ${foto.url960} 960w, ${foto.url1800} 1800w`}
      sizes={TAMANOS}
      width={foto.ancho}
      height={foto.alto}
      alt={altDeFoto(foto, obra)}
      loading={i === 0 ? 'eager' : 'lazy'}
      fetchPriority={i === 0 ? 'high' : 'auto'}
      decoding="async"
    />
  )

  // La primera foto es la de la tarjeta: comparten nombre de transición y una crece hasta la otra.
  const transicion = (foto: ReactNode) => (
    <ViewTransition name={`obra-${obra.slug}`} share="obra" default="none">
      {foto}
    </ViewTransition>
  )

  const galeria = (
    <div
      className={estilos.galeria}
      onKeyDown={alTeclear}
      {...(varias && {
        role: 'group',
        'aria-roledescription': 'galería',
        'aria-label': `Fotos de ${obra.titulo}`,
      })}
    >
      {varias && (
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html:
                '[data-tira]{flex-direction:column;align-items:stretch;overflow:visible;gap:1.5rem}' +
                '[data-tira]>li{flex:none}' +
                '[data-miniaturas]{display:none}',
            }}
          />
        </noscript>
      )}
      <ul
        ref={tira}
        data-tira=""
        className={varias ? `${estilos.tira} ${estilos.tiraVarias}` : estilos.tira}
        style={alto === null ? undefined : { height: alto }}
        {...(varias && { tabIndex: 0, 'aria-label': 'Fotos, deslizá o usá las flechas' })}
      >
        {fotos.map((foto, i) => (
          <li key={foto.id} className={estilos.diapositiva}>
            <button
              type="button"
              className={estilos.ampliar}
              aria-label={varias ? `Ampliar foto ${i + 1} de ${total}` : 'Ampliar foto'}
              onClick={() => setEnVisor(i)}
            >
              {i === 0 ? transicion(imagen(foto, i)) : imagen(foto, i)}
              <span className={estilos.lupa} aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M15.5 15.5 21 21M7 10h6m-3-3v6" />
                  <circle cx="10" cy="10" r="7" />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {varias && (
        <div data-miniaturas="" className={estilos.pie}>
          <div ref={miniaturas} className={estilos.miniaturas}>
            {fotos.map((foto, i) => (
              <button
                key={foto.id}
                type="button"
                className={estilos.miniatura}
                aria-label={`Ver foto ${i + 1} de ${total}`}
                aria-current={i === activa ? 'true' : undefined}
                onClick={() => ir(i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- las versiones ya están optimizadas y se sirven directamente */}
                <img
                  src={foto.url480}
                  width={foto.ancho}
                  height={foto.alto}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ))}
          </div>
          <p className={estilos.posicion} role="status">
            Foto {activa + 1} de {total}
          </p>
        </div>
      )}
    </div>
  )

  return (
    <>
      {galeria}
      {enVisor !== null && (
        <VisorFoto fotos={fotos} obra={obra} inicial={enVisor} onCerrar={alCerrarVisor} />
      )}
    </>
  )
}
