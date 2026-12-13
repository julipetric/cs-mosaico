'use client'

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type PointerEvent as EventoPuntero,
  type SetStateAction,
} from 'react'
import { achicar } from '../achicar'
import { LIMITES, MENSAJE_MAXIMO_FOTOS } from '../formulario'
import { ErrorDeSubida, subirFoto, type FotoSubida } from '../subir'
import estilos from '../panel.module.css'
import propios from './Fotos.module.css'

export type FaseFoto = 'espera' | 'preparando' | 'subiendo' | 'lista' | 'error'

/** Una foto del editor: ya guardada en la obra, o en alguna etapa de su subida. */
export interface ItemFoto {
  clave: string
  fase: FaseFoto
  progreso: number
  vista: string | null
  foto: FotoSubida | null
  error: string | null
  /** El error pide volver a entrar: reintentar sirve después de iniciar sesión. */
  errorDeSesion: boolean
  /** La imagen ya está lista para subirse otra vez; si no se pudo leer, sólo queda quitarla. */
  reintentable: boolean
}

const SIMULTANEAS = 2
const NO_SE_LEE = 'El navegador no pudo leer esta foto. Probá con otra.'

let contador = 0
const nuevaClave = () => `f${++contador}`

export function itemDeFoto(foto: FotoSubida): ItemFoto {
  return {
    clave: nuevaClave(),
    fase: 'lista',
    progreso: 100,
    vista: foto.url480,
    foto,
    error: null,
    errorDeSesion: false,
    reintentable: false,
  }
}

interface Props {
  items: ItemFoto[]
  onItems: Dispatch<SetStateAction<ItemFoto[]>>
  /** Error de este campo devuelto por el servidor o por la comprobación previa. */
  error?: string
  /** Fotos que el servidor no aceptó al guardar, por id de foto, con lo que hay que hacer. */
  erroresPorFoto?: Record<string, string>
  idError: string
  idBoton: string
}

function descripcion(item: ItemFoto, posicion: number): string {
  switch (item.fase) {
    case 'espera':
      return 'Esperando su turno…'
    case 'preparando':
      return 'Preparando…'
    case 'subiendo':
      return `Subiendo… ${item.progreso}%`
    case 'lista':
      return posicion === 0 ? 'Foto principal' : 'Lista'
    case 'error':
      return item.error ?? 'No se pudo subir.'
  }
}

/**
 * Fotos de la obra: elegir de la galería o sacar con la cámara, avance por foto, reintento,
 * reordenar con botones o arrastrando, marcar la principal y quitar. Se achican y suben de
 * a dos por vez para no agotar la memoria de un celular viejo.
 */
export function CargadorFotos({ items, onItems, error, erroresPorFoto = {}, idError, idBoton }: Props) {
  const entradaGaleria = useRef<HTMLInputElement>(null)
  const entradaCamara = useRef<HTMLInputElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const archivos = useRef(new Map<string, File>())
  const reducidas = useRef(new Map<string, Blob>())
  const vistasLocales = useRef(new Map<string, string>())
  const cola = useRef<string[]>([])
  const activas = useRef(0)
  const itemsActuales = useRef(items)
  const [anuncio, setAnuncio] = useState('')
  const [limite, setLimite] = useState(false)
  const [arrastrada, setArrastrada] = useState<string | null>(null)
  const [sobre, setSobre] = useState<string | null>(null)

  useEffect(() => {
    itemsActuales.current = items
  }, [items])

  useEffect(() => {
    const locales = vistasLocales.current
    return () => {
      for (const url of locales.values()) URL.revokeObjectURL(url)
      locales.clear()
    }
  }, [])

  function cambiar(clave: string, cambios: Partial<ItemFoto>) {
    onItems((previos) => previos.map((i) => (i.clave === clave ? { ...i, ...cambios } : i)))
  }

  function soltarVistaLocal(clave: string) {
    const url = vistasLocales.current.get(clave)
    if (url) URL.revokeObjectURL(url)
    vistasLocales.current.delete(clave)
  }

  async function procesar(clave: string) {
    const archivo = archivos.current.get(clave)
    if (!archivo) return
    let reducida = reducidas.current.get(clave)
    if (!reducida) {
      cambiar(clave, { fase: 'preparando', progreso: 0, error: null, errorDeSesion: false })
      try {
        reducida = await achicar(archivo)
      } catch {
        cambiar(clave, { fase: 'error', error: NO_SE_LEE, reintentable: false })
        setAnuncio(`Una foto no se pudo leer. ${NO_SE_LEE}`)
        archivos.current.delete(clave)
        return
      }
      if (!archivos.current.has(clave)) return
      reducidas.current.set(clave, reducida)
      const url = URL.createObjectURL(reducida)
      vistasLocales.current.set(clave, url)
      cambiar(clave, { vista: url })
    }
    cambiar(clave, { fase: 'subiendo', progreso: 0, error: null, errorDeSesion: false })
    try {
      const foto = await subirFoto(reducida, (progreso) => cambiar(clave, { progreso }))
      if (!archivos.current.has(clave)) return
      archivos.current.delete(clave)
      reducidas.current.delete(clave)
      cambiar(clave, { fase: 'lista', progreso: 100, foto })
    } catch (e) {
      const mensaje = e instanceof ErrorDeSubida ? e.message : 'No se pudo subir la foto. Reintentá.'
      cambiar(clave, {
        fase: 'error',
        error: mensaje,
        errorDeSesion: e instanceof ErrorDeSubida && e.sesion,
        reintentable: true,
      })
      setAnuncio(`Una foto no se pudo subir. ${mensaje}`)
    }
  }

  function correr() {
    while (activas.current < SIMULTANEAS && cola.current.length > 0) {
      const clave = cola.current.shift()!
      activas.current++
      void procesar(clave).finally(() => {
        activas.current--
        correr()
      })
    }
  }

  function agregar(lista: FileList | null) {
    if (!lista || lista.length === 0) return
    const elegidas = Array.from(lista)
    const lugar = Math.max(0, LIMITES.fotos - itemsActuales.current.length)
    const aceptadas = elegidas.slice(0, lugar)
    setLimite(elegidas.length > lugar)
    if (aceptadas.length === 0) return
    const nuevas: ItemFoto[] = aceptadas.map((archivo) => {
      const clave = nuevaClave()
      archivos.current.set(clave, archivo)
      cola.current.push(clave)
      return { clave, fase: 'espera', progreso: 0, vista: null, foto: null, error: null, errorDeSesion: false, reintentable: false }
    })
    onItems((previos) => [...previos, ...nuevas])
    correr()
  }

  function reintentar(clave: string) {
    if (!archivos.current.has(clave)) return
    cambiar(clave, { fase: 'espera', progreso: 0, error: null, errorDeSesion: false })
    cola.current.push(clave)
    correr()
  }

  function quitar(clave: string, posicion: number) {
    archivos.current.delete(clave)
    reducidas.current.delete(clave)
    cola.current = cola.current.filter((c) => c !== clave)
    soltarVistaLocal(clave)
    onItems((previos) => previos.filter((i) => i.clave !== clave))
    setLimite(false)
    setAnuncio(`Se quitó la foto ${posicion + 1}.`)
    boton.current?.focus()
  }

  function moverA(clave: string, destino: number) {
    const desde = itemsActuales.current.findIndex((i) => i.clave === clave)
    const hasta = Math.min(Math.max(destino, 0), itemsActuales.current.length - 1)
    if (desde < 0 || desde === hasta) return false
    onItems((previos) => {
      const copia = [...previos]
      const [item] = copia.splice(desde, 1)
      copia.splice(hasta, 0, item)
      return copia
    })
    const total = itemsActuales.current.length
    setAnuncio(
      hasta === 0
        ? `La foto pasó al lugar 1 de ${total}: ahora es la principal.`
        : `La foto pasó al lugar ${hasta + 1} de ${total}.`,
    )
    return true
  }

  function empezarArrastre(e: EventoPuntero<HTMLElement>, clave: string) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setArrastrada(clave)
    setSobre(clave)
  }

  function arrastrar(e: EventoPuntero<HTMLElement>) {
    if (!arrastrada) return
    const debajo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-foto]')
    if (debajo?.dataset.foto) setSobre(debajo.dataset.foto)
  }

  function terminarArrastre(e: EventoPuntero<HTMLElement>, soltar: boolean) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    if (soltar && arrastrada && sobre && sobre !== arrastrada) {
      moverA(
        arrastrada,
        itemsActuales.current.findIndex((i) => i.clave === sobre),
      )
    }
    setArrastrada(null)
    setSobre(null)
  }

  const total = items.length
  const lleno = total >= LIMITES.fotos

  return (
    <div className={propios.cargador}>
      <div className={propios.botones}>
        <button
          ref={boton}
          id={idBoton}
          type="button"
          className={`${estilos.boton} ${estilos.principal}`}
          disabled={lleno}
          aria-describedby={error ? idError : undefined}
          onClick={() => entradaGaleria.current?.click()}
        >
          Elegir fotos
        </button>
        <button
          type="button"
          className={estilos.boton}
          disabled={lleno}
          onClick={() => entradaCamara.current?.click()}
        >
          Sacar una foto
        </button>
        <input
          ref={entradaGaleria}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            agregar(e.target.files)
            e.target.value = ''
          }}
        />
        <input
          ref={entradaCamara}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            agregar(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      <p className={estilos.ayuda}>
        {total === 0
          ? `Hasta ${LIMITES.fotos} fotos. La primera es la que se ve en la lista.`
          : `${total} de ${LIMITES.fotos} fotos. La primera es la principal.`}
      </p>
      {(limite || lleno) && <p className={propios.limite}>{MENSAJE_MAXIMO_FOTOS}</p>}
      {error && (
        <p id={idError} className={propios.error}>
          {error}
        </p>
      )}

      {total > 0 && (
        <ol className={propios.lista} aria-label="Fotos de la obra">
          {items.map((item, posicion) => {
            const rechazo = item.foto ? erroresPorFoto[item.foto.id] : undefined
            const sobreEsta = arrastrada !== null && sobre === item.clave && arrastrada !== item.clave
            const clases = [
              propios.foto,
              item.fase === 'error' || rechazo ? propios.fotoError : '',
              arrastrada === item.clave ? propios.fotoArrastrada : '',
              sobreEsta ? propios.fotoDestino : '',
            ].join(' ')
            const nombre = `Foto ${posicion + 1}`
            return (
              <li key={item.clave} className={clases} data-foto={item.clave}>
                <span
                  className={propios.asa}
                  aria-hidden="true"
                  onPointerDown={(e) => empezarArrastre(e, item.clave)}
                  onPointerMove={arrastrar}
                  onPointerUp={(e) => terminarArrastre(e, true)}
                  onPointerCancel={(e) => terminarArrastre(e, false)}
                  title="Arrastrar para cambiar el orden"
                >
                  <span className={propios.puntos} />
                </span>
                <div className={propios.miniatura}>
                  {item.vista ? (
                    // eslint-disable-next-line @next/next/no-img-element -- vista previa local o miniatura ya optimizada
                    <img src={item.vista} alt={`Vista previa de la foto ${posicion + 1}`} draggable={false} />
                  ) : (
                    <span className={propios.sinVista} aria-hidden="true" />
                  )}
                </div>
                <div className={propios.datos}>
                  <p className={propios.nombre}>
                    {nombre}
                    {posicion === 0 && <span className={propios.insignia}>Principal</span>}
                  </p>
                  <p className={item.fase === 'error' || rechazo ? propios.estadoError : propios.estado}>
                    {rechazo ??
                      (posicion === 0 && item.fase === 'lista'
                        ? 'Se ve primero en la lista'
                        : descripcion(item, posicion))}
                  </p>
                  {(item.fase === 'subiendo' || item.fase === 'preparando') && (
                    <progress
                      className={propios.progreso}
                      max={100}
                      value={item.fase === 'subiendo' ? item.progreso : undefined}
                      aria-label={`Avance de la foto ${posicion + 1}`}
                    />
                  )}
                </div>
                <div className={propios.acciones}>
                  {item.fase === 'error' && item.reintentable && (
                    <button
                      type="button"
                      className={`${estilos.boton} ${propios.chico} ${estilos.principal}`}
                      onClick={() => reintentar(item.clave)}
                    >
                      Reintentar
                      <span className={estilos.soloLector}> la foto {posicion + 1}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${estilos.boton} ${propios.chico} ${propios.flecha}`}
                    aria-disabled={posicion === 0}
                    aria-label={`Mover la foto ${posicion + 1} hacia arriba`}
                    onClick={() => posicion > 0 && moverA(item.clave, posicion - 1)}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    className={`${estilos.boton} ${propios.chico} ${propios.flecha}`}
                    aria-disabled={posicion === total - 1}
                    aria-label={`Mover la foto ${posicion + 1} hacia abajo`}
                    onClick={() => posicion < total - 1 && moverA(item.clave, posicion + 1)}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  {posicion > 0 && (
                    <button
                      type="button"
                      className={`${estilos.boton} ${propios.chico}`}
                      onClick={() => moverA(item.clave, 0)}
                    >
                      Hacer principal
                      <span className={estilos.soloLector}> la foto {posicion + 1}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${estilos.boton} ${propios.chico} ${propios.quitar} ${estilos.peligroSuave}`}
                    onClick={() => quitar(item.clave, posicion)}
                  >
                    Quitar
                    <span className={estilos.soloLector}> la foto {posicion + 1}</span>
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      <p className={estilos.soloLector} role="status" aria-live="polite">
        {anuncio}
      </p>
    </div>
  )
}
