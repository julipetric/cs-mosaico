'use client'

import {
  useEffect,
  useRef,
  useState,
  ViewTransition,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
} from 'react'
import { altDeFoto, type Foto, type Obra } from '@/dominio/obra'
import estilos from './GaleriaObra.module.css'
import { VisorFoto } from './VisorFoto'

interface Props {
  fotos: Foto[]
  obra: Pick<Obra, 'titulo' | 'categoria' | 'slug'>
  /** Pone las miniaturas en una columna al lado, para que una foto vertical llegue más alto. */
  enColumna?: boolean
}

/** Ancho con que se muestra la foto principal: la mitad escritorio y todo el ancho en el celular. */
const TAMANOS = '(min-width: 64em) 58vw, 100vw'

/**
 * Fotos de la ficha. Cada una se muestra entera, en su proporción, dentro del alto de la
 * pantalla. Con varias, las fotos forman una tira horizontal con anclaje por foto (se desliza
 * con el dedo o el trackpad), con las miniaturas debajo o al lado como botones. La tira mide siempre lo
 * que la foto más alta, así nada se corre al pasar de una a otra. Las flechas, Inicio y Fin del
 * teclado cambian de foto y la posición se anuncia como "Foto 2 de 3". Las fotos que no se ven
 * quedan inertes: el teclado sólo llega a la que está a la vista. Tocar una foto la abre en el
 * visor a pantalla completa, y al cerrarlo la tira y el foco quedan en la última que se vio.
 * Sin JavaScript la tira queda como una columna con todas las fotos a la vista.
 */
export function GaleriaObra({ fotos, obra, enColumna = false }: Props) {
  const [activa, setActiva] = useState(0)
  const [enVisor, setEnVisor] = useState<number | null>(null)
  const tira = useRef<HTMLUListElement>(null)
  const miniaturas = useRef<HTMLDivElement>(null)
  const porEnfocar = useRef(false)
  const total = fotos.length

  // La miniatura de la foto activa se mantiene a la vista dentro de su fila.
  useEffect(() => {
    const fila = miniaturas.current
    const boton = fila?.children[activa] as HTMLElement | undefined
    if (!fila || !boton) return
    fila.scrollTo({
      left: boton.offsetLeft - (fila.clientWidth - boton.offsetWidth) / 2,
      top: boton.offsetTop - (fila.clientHeight - boton.offsetHeight) / 2,
    })
  }, [activa])

  // Al cerrar el visor el foco va a la foto que se estaba viendo, que puede no ser la que lo abrió.
  useEffect(() => {
    if (!porEnfocar.current || enVisor !== null) return
    porEnfocar.current = false
    tira.current?.children[activa]?.querySelector('button')?.focus({ preventScroll: true })
  }, [activa, enVisor])

  if (total === 0) return null

  function activar(destino: number) {
    if (destino === activa) return
    // La foto que deja de verse queda inerte: si tenía el foco, lo toma la tira.
    if (tira.current?.children[activa]?.contains(document.activeElement)) {
      tira.current.focus({ preventScroll: true })
    }
    setActiva(destino)
  }

  function alDeslizar(e: UIEvent<HTMLUListElement>) {
    if (total < 2) return
    const { scrollLeft, clientWidth } = e.currentTarget
    activar(Math.min(total - 1, Math.max(0, Math.round(scrollLeft / clientWidth))))
  }

  function ir(indice: number, behavior?: ScrollBehavior) {
    const el = tira.current
    if (!el) return
    const destino = Math.min(total - 1, Math.max(0, indice))
    el.scrollTo({ left: destino * el.clientWidth, behavior })
    activar(destino)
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
    if (!varias) return
    porEnfocar.current = true
    ir(indice, 'instant')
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
      alt={altDeFoto(foto, obra, { numero: i + 1, total })}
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
      className={enColumna ? `${estilos.galeria} ${estilos.enColumna}` : estilos.galeria}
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
        onScroll={alDeslizar}
        {...(varias && { tabIndex: 0, 'aria-label': 'Fotos, deslizá o usá las flechas' })}
      >
        {fotos.map((foto, i) => (
          <li
            key={foto.id}
            className={estilos.diapositiva}
            style={{ '--razon': foto.ancho / foto.alto } as CSSProperties}
            inert={i !== activa}
          >
            <button
              type="button"
              className={estilos.ampliar}
              aria-label={`Ampliar: ${altDeFoto(foto, obra, { numero: i + 1, total })}`}
              onClick={() => setEnVisor(i)}
            >
              {i === 0 ? transicion(imagen(foto, i)) : imagen(foto, i)}
              <span className={estilos.lupa}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M15.5 15.5 21 21M7 10h6m-3-3v6" />
                  <circle cx="10" cy="10" r="7" />
                </svg>
                <span className={estilos.lupaTexto}>Ampliar</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {varias && (
        <div data-miniaturas="" className={estilos.pista}>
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
          <p role="status" className={estilos.cuenta}>
            <span className={estilos.soloLector}>Foto </span>
            {activa + 1} de {total}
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
