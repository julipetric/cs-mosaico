'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Ambiente, Estado } from '@/dominio/obra'
import { guardarObra } from '../acciones'
import { LIMITES, type FormularioObra } from '../formulario'
import estilos from '../panel.module.css'
import type { FotoSubida } from '../subir'
import { useAccion } from '../useAccion'
import { useConfirmarAtras } from '../useConfirmarAtras'
import { Aviso } from './Aviso'
import { CargadorFotos, itemDeFoto, type ItemFoto } from './CargadorFotos'
import { Dialogo } from './Dialogo'
import { DialogoEliminar } from './DialogoEliminar'
import propios from './Editor.module.css'

const NUEVA = '__nueva__'

const ESTADOS: { valor: Estado; texto: string; ayuda: string }[] = [
  { valor: 'por_encargo', texto: 'Por encargo', ayuda: 'La hago cuando la piden.' },
  { valor: 'disponible', texto: 'Disponible', ayuda: 'Ya está hecha y se puede llevar.' },
  { valor: 'vendida', texto: 'Vendida', ayuda: 'Se sigue viendo, sin precio.' },
]

const AMBIENTES: { valor: '' | Ambiente; texto: string }[] = [
  { valor: '', texto: 'Sin definir' },
  { valor: 'exterior', texto: 'Exterior' },
  { valor: 'interior', texto: 'Interior' },
  { valor: 'ambos', texto: 'Exterior o interior' },
]

export interface ObraDeEditor {
  id: string
  slug: string
  titulo: string
  categoriaId: string
  estado: Estado
  precio: number | null
  stock: number | null
  medidas: string | null
  tiempoEncargo: string | null
  ambiente: Ambiente | null
  descripcion: string | null
  destacada: boolean
  visible: boolean
  fotos: FotoSubida[]
}

interface Props {
  obra?: ObraDeEditor
  categorias: { id: string; nombre: string; medidas: string | null; tiempoEncargo: string | null }[]
}

interface Valores {
  titulo: string
  categoriaId: string
  categoriaNueva: string
  estado: Estado
  precio: string
  stock: string
  medidas: string
  tiempoEncargo: string
  ambiente: '' | Ambiente
  descripcion: string
  destacada: boolean
  visible: boolean
}

function valoresIniciales(obra?: ObraDeEditor): Valores {
  return {
    titulo: obra?.titulo ?? '',
    categoriaId: obra?.categoriaId ?? '',
    categoriaNueva: '',
    estado: obra?.estado ?? 'por_encargo',
    precio: obra?.precio == null ? '' : new Intl.NumberFormat('es-AR').format(obra.precio),
    stock: String(obra?.stock ?? 1),
    medidas: obra?.medidas ?? '',
    tiempoEncargo: obra?.tiempoEncargo ?? '',
    ambiente: obra?.ambiente ?? '',
    descripcion: obra?.descripcion ?? '',
    destacada: obra?.destacada ?? false,
    visible: obra?.visible ?? true,
  }
}

/**
 * Todo lo que la persona puede cambiar, en una forma comparable para saber si hay cambios sin
 * guardar. Una foto que todavía no terminó de subirse cuenta como cambio.
 */
function huella(v: Valores, fotos: (string | undefined)[]): string {
  return JSON.stringify([v, fotos])
}

const idsDeFotos = (items: ItemFoto[]) => items.map((i) => (i.fase === 'lista' ? i.foto?.id : i.fase))

type Destino =
  | { tipo: 'enlace'; href: string }
  | { tipo: 'formulario'; formulario: HTMLFormElement }
  | { tipo: 'atras' }

const FOCO_DE_CAMPO = [
  'titulo', 'categoria', 'estado', 'precio', 'stock', 'medidas', 'tiempoEncargo', 'ambiente', 'descripcion', 'fotos',
]

/**
 * Alta y edición de una obra, con sus fotos. Usa el mismo formulario para las dos.
 *
 * El router conserva en memoria la pantalla que se deja, con todo lo escrito, y la vuelve a
 * mostrar tal cual si se entra otra vez a la misma dirección. Al dejarla, el formulario se
 * reinicia: lo que se descartó o ya se guardó no reaparece en el próximo alta ni en la
 * próxima edición.
 */
export function EditorObra(props: Props) {
  const [visita, setVisita] = useState(0)
  const reiniciar = useCallback(() => setVisita((v) => v + 1), [])
  return <FormularioEditor key={visita} {...props} alDejarla={reiniciar} />
}

function FormularioEditor({ obra, categorias, alDejarla }: Props & { alDejarla: () => void }) {
  useEffect(() => alDejarla, [alDejarla])
  const router = useRouter()
  const base = useId()
  const id = (campo: string) => `${base}-${campo}`
  const [valores, setValores] = useState(() => valoresIniciales(obra))
  const [items, setItems] = useState<ItemFoto[]>(() => (obra?.fotos ?? []).map(itemDeFoto))
  // Lo último guardado: con qué se compara lo escrito para saber si hay cambios.
  const [guardado, setGuardado] = useState(() => ({
    valores: valoresIniciales(obra),
    fotos: (obra?.fotos ?? []).map((f) => f.id) as (string | undefined)[],
  }))
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [guardada, setGuardada] = useState(false)
  const [destino, setDestino] = useState<Destino | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const { pendiente, aviso, ejecutar } = useAccion()
  const enCurso = useRef(false)
  const saliendo = useRef(false)

  const sucio = !guardada && huella(valores, idsDeFotos(items)) !== huella(guardado.valores, guardado.fotos)
  const atras = useConfirmarAtras(sucio, () => setDestino({ tipo: 'atras' }))
  const sucioRef = useRef(false)
  useEffect(() => {
    sucioRef.current = sucio
  }, [sucio])

  // Cerrar o recargar la pestaña con cambios sin guardar pide confirmación al navegador.
  useEffect(() => {
    if (!sucio) return
    const avisar = (e: BeforeUnloadEvent) => {
      if (saliendo.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [sucio])

  // Los enlaces y botones de salida del panel, mientras hay cambios, pasan por el diálogo.
  useEffect(() => {
    function alClick(e: MouseEvent) {
      if (!sucioRef.current || saliendo.current || e.defaultPrevented) return
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const enlace = (e.target as Element).closest<HTMLAnchorElement>('a[href]')
      if (!enlace || enlace.target === '_blank' || enlace.hasAttribute('download')) return
      const url = new URL(enlace.href, location.href)
      if (url.origin !== location.origin) return
      e.preventDefault()
      e.stopPropagation()
      setDestino({ tipo: 'enlace', href: url.pathname + url.search })
    }
    function alEnviar(e: SubmitEvent) {
      const formulario = e.target as HTMLFormElement
      if (!sucioRef.current || saliendo.current || formulario.dataset.editor !== undefined) return
      e.preventDefault()
      e.stopPropagation()
      setDestino({ tipo: 'formulario', formulario })
    }
    document.addEventListener('click', alClick, true)
    document.addEventListener('submit', alEnviar, true)
    return () => {
      document.removeEventListener('click', alClick, true)
      document.removeEventListener('submit', alEnviar, true)
    }
  }, [])

  function cambiar<K extends keyof Valores>(campo: K, valor: Valores[K], errorDe?: string) {
    setValores((v) => ({ ...v, [campo]: valor }))
    const clave = errorDe ?? campo
    quitarError(clave)
  }

  function quitarError(clave: string) {
    setCampos((previos) => {
      const resto = Object.entries(previos).filter(([k]) => k !== clave && !(clave === 'fotos' && k.startsWith('foto:')))
      return resto.length === Object.keys(previos).length ? previos : Object.fromEntries(resto)
    })
  }

  function enfocar(campo: string, v: Valores = valores) {
    const destinoFoco =
      campo === 'categoria' ? (v.categoriaId === NUEVA ? 'categoriaNueva' : 'categoria') : campo === 'estado' ? `estado-${v.estado}` : campo
    document.getElementById(id(destinoFoco))?.focus()
  }

  function guardar(e: FormEvent) {
    e.preventDefault()
    if (enCurso.current || pendiente || guardada) return

    const sinTerminar = items.filter((i) => i.fase !== 'lista')
    if (sinTerminar.length > 0) {
      const conError = sinTerminar.some((i) => i.fase === 'error')
      setCampos({
        fotos: conError
          ? 'Hay fotos que no se pudieron subir. Reintentá o quitalas y guardá de nuevo.'
          : 'Hay fotos que todavía se están subiendo. Esperá a que terminen y guardá de nuevo.',
      })
      enfocar('fotos')
      return
    }

    const nueva = valores.categoriaId === NUEVA
    const formulario: FormularioObra = {
      titulo: valores.titulo,
      categoriaId: nueva ? '' : valores.categoriaId,
      categoriaNueva: nueva ? valores.categoriaNueva : '',
      estado: valores.estado,
      precio: valores.precio,
      stock: valores.estado === 'disponible' ? Number(valores.stock) : null,
      medidas: valores.medidas,
      tiempoEncargo: valores.tiempoEncargo,
      ambiente: valores.ambiente,
      descripcion: valores.descripcion,
      destacada: valores.destacada,
      visible: valores.visible,
      fotoIds: items.map((i) => i.foto!.id),
    }

    enCurso.current = true
    setCampos({})
    ejecutar(
      () => guardarObra(obra?.id ?? null, formulario),
      (r) => {
        enCurso.current = false
        if (r.ok) {
          saliendo.current = true
          setGuardada(true)
          const destinoLista = `/panel?guardada=${r.id ?? obra?.id ?? ''}`
          void atras.liberar().then(() => router.push(destinoLista))
          return
        }
        if (r.campos) {
          setCampos(r.campos)
          const primero = FOCO_DE_CAMPO.find((c) => r.campos?.[c])
          if (primero) enfocar(primero)
        }
      },
    )
  }

  /** Se decidió no salir: si el aviso vino de Atrás, la entrada de historial se vuelve a poner. */
  function seguirEditando() {
    if (destino?.tipo === 'atras') atras.reponer()
    setDestino(null)
  }

  function irA(d: Destino) {
    saliendo.current = true
    setDestino(null)
    if (d.tipo === 'atras') {
      atras.confirmar()
      return
    }
    void atras.liberar().then(() => {
      if (d.tipo === 'enlace') router.push(d.href)
      else d.formulario.requestSubmit()
    })
  }

  const errorDeSesion = items.some((i) => i.errorDeSesion)
  const erroresPorFoto = Object.fromEntries(
    Object.entries(campos)
      .filter(([k]) => k.startsWith('foto:'))
      .map(([k, v]) => [k.slice('foto:'.length), v]),
  )
  const idFotos = id('fotos')
  const mostrarStock = valores.estado === 'disponible'
  const bloqueado = pendiente || guardada
  const categoriaElegida = categorias.find((c) => c.id === valores.categoriaId)

  const campo = (nombre: string) => ({
    id: id(nombre),
    'aria-invalid': campos[nombre] ? (true as const) : undefined,
    'aria-describedby': campos[nombre] ? id(`${nombre}-error`) : undefined,
  })
  const errorDe = (nombre: string) =>
    campos[nombre] ? (
      <p id={id(`${nombre}-error`)} className={propios.error}>
        {campos[nombre]}
      </p>
    ) : null

  /** Campo que, vacío, toma el valor de la categoría: lo dice cuando la categoría tiene uno. */
  const heredable = (nombre: 'medidas' | 'tiempoEncargo') => {
    const valor = categoriaElegida?.[nombre]
    const idAyuda = id(`${nombre}-ayuda`)
    const atributos = campo(nombre)
    return {
      atributos: {
        ...atributos,
        'aria-describedby':
          [valor ? idAyuda : undefined, atributos['aria-describedby']].filter(Boolean).join(' ') || undefined,
      },
      ayuda: valor ? (
        <p id={idAyuda} className={estilos.ayuda}>
          Si lo dejás vacío se usa el de la categoría: {valor}.
        </p>
      ) : null,
    }
  }
  const medidas = heredable('medidas')
  const tiempo = heredable('tiempoEncargo')

  return (
    <>
      <h1>{obra ? 'Editar obra' : 'Agregar obra'}</h1>

      <form onSubmit={guardar} noValidate data-editor="" className={propios.formulario}>
        <section className={propios.bloque} aria-labelledby={id('titulo-fotos')}>
          <h2 id={id('titulo-fotos')} className={propios.subtitulo}>
            Fotos <span className={propios.obligatorio}>(obligatorio: al menos una)</span>
          </h2>
          <CargadorFotos erroresPorFoto={erroresPorFoto} items={items} onItems={(cambio) => {
              setItems(cambio)
              quitarError('fotos')
            }} error={campos.fotos} idError={id('fotos-error')} idBoton={idFotos} />
        </section>

        <section className={propios.bloque}>
          <div className={estilos.campo}>
            <label htmlFor={id('titulo')}>
              Título <span className={propios.obligatorio}>(obligatorio)</span>
            </label>
            <input
              {...campo('titulo')}
              className={estilos.entrada}
              value={valores.titulo}
              maxLength={LIMITES.titulo}
              autoComplete="off"
              aria-required="true"
              onChange={(e) => cambiar('titulo', e.target.value)}
            />
            {errorDe('titulo')}
          </div>

          <div className={estilos.campo}>
            <label htmlFor={id('categoria')}>
              Categoría <span className={propios.obligatorio}>(obligatorio)</span>
            </label>
            <select
              {...campo('categoria')}
              className={estilos.entrada}
              value={valores.categoriaId}
              aria-required="true"
              onChange={(e) => cambiar('categoriaId', e.target.value, 'categoria')}
            >
              <option value="">Elegí una categoría</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
              <option value={NUEVA}>Otra: escribir una nueva…</option>
            </select>
            {valores.categoriaId === NUEVA && (
              <input
                id={id('categoriaNueva')}
                className={estilos.entrada}
                value={valores.categoriaNueva}
                maxLength={LIMITES.categoriaNueva}
                autoComplete="off"
                placeholder="Nombre de la categoría nueva"
                aria-label="Nombre de la categoría nueva"
                aria-invalid={campos.categoria ? true : undefined}
                aria-describedby={campos.categoria ? id('categoria-error') : undefined}
                onChange={(e) => cambiar('categoriaNueva', e.target.value, 'categoria')}
              />
            )}
            {errorDe('categoria')}
          </div>
        </section>

        <section className={propios.bloque}>
          <fieldset className={propios.grupo} aria-describedby={campos.estado ? id('estado-error') : undefined}>
            <legend>Estado</legend>
            <div className={propios.estados}>
              {ESTADOS.map((e) => (
                <label key={e.valor} className={propios.estadoOpcion}>
                  <input
                    id={id(`estado-${e.valor}`)}
                    type="radio"
                    name={id('estado')}
                    checked={valores.estado === e.valor}
                    onChange={() => cambiar('estado', e.valor)}
                  />
                  <span>
                    <strong>{e.texto}</strong>
                    <span className={estilos.ayuda}>{e.ayuda}</span>
                  </span>
                </label>
              ))}
            </div>
            {errorDe('estado')}
          </fieldset>

          {mostrarStock && (
            <div className={estilos.campo}>
              <label htmlFor={id('stock')}>¿Cuántas hay?</label>
              <input
                {...campo('stock')}
                className={`${estilos.entrada} ${propios.corto}`}
                value={valores.stock}
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                onChange={(e) => cambiar('stock', e.target.value)}
              />
              {errorDe('stock')}
            </div>
          )}

          <div className={estilos.campo}>
            <label htmlFor={id('precio')}>Precio en pesos</label>
            <input
              {...campo('precio')}
              className={`${estilos.entrada} ${propios.corto}`}
              value={valores.precio}
              inputMode="numeric"
              autoComplete="off"
              maxLength={40}
              placeholder="45.000"
              onChange={(e) => cambiar('precio', e.target.value)}
            />
            <p className={estilos.ayuda}>Si lo dejás vacío, la página dice «Precio a consultar».</p>
            {errorDe('precio')}
          </div>
        </section>

        <section className={propios.bloque}>
          <div className={estilos.campo}>
            <label htmlFor={id('medidas')}>Medidas</label>
            <input
              {...medidas.atributos}
              className={estilos.entrada}
              value={valores.medidas}
              maxLength={LIMITES.medidas}
              autoComplete="off"
              placeholder="Por ejemplo, 30 × 40 cm"
              onChange={(e) => cambiar('medidas', e.target.value)}
            />
            {medidas.ayuda}
            {errorDe('medidas')}
          </div>

          <div className={estilos.campo}>
            <label htmlFor={id('tiempoEncargo')}>Tiempo de encargo</label>
            <input
              {...tiempo.atributos}
              className={estilos.entrada}
              value={valores.tiempoEncargo}
              maxLength={LIMITES.tiempoEncargo}
              autoComplete="off"
              placeholder="Por ejemplo, 7 días"
              onChange={(e) => cambiar('tiempoEncargo', e.target.value)}
            />
            {tiempo.ayuda}
            {errorDe('tiempoEncargo')}
          </div>

          <div className={estilos.campo}>
            <label htmlFor={id('ambiente')}>Ambiente</label>
            <select
              {...campo('ambiente')}
              className={estilos.entrada}
              value={valores.ambiente}
              onChange={(e) => cambiar('ambiente', e.target.value as Valores['ambiente'])}
            >
              {AMBIENTES.map((a) => (
                <option key={a.valor} value={a.valor}>
                  {a.texto}
                </option>
              ))}
            </select>
            {errorDe('ambiente')}
          </div>

          <div className={estilos.campo}>
            <label htmlFor={id('descripcion')}>Descripción</label>
            <textarea
              {...campo('descripcion')}
              className={`${estilos.entrada} ${propios.area}`}
              value={valores.descripcion}
              maxLength={LIMITES.descripcion}
              rows={5}
              onChange={(e) => cambiar('descripcion', e.target.value)}
            />
            {errorDe('descripcion')}
          </div>
        </section>

        <section className={propios.bloque}>
          <label className={propios.casilla}>
            <input
              type="checkbox"
              checked={valores.visible}
              onChange={(e) => cambiar('visible', e.target.checked)}
            />
            <span>
              <strong>Se ve en la página</strong>
              <span className={estilos.ayuda}>Si la destildás, queda guardada pero oculta.</span>
            </span>
          </label>
          <label className={propios.casilla}>
            <input
              type="checkbox"
              checked={valores.destacada}
              onChange={(e) => cambiar('destacada', e.target.checked)}
            />
            <span>
              <strong>Destacada</strong>
              <span className={estilos.ayuda}>Aparece en el inicio de la página.</span>
            </span>
          </label>
        </section>

        {obra && (
          <section className={propios.bloque}>
            {obra.visible && (
              <a className={estilos.boton} href={`/obras/${obra.slug}`} target="_blank" rel="noopener">
                Ver en la página
                <span className={estilos.soloLector}> (se abre en otra pestaña)</span>
              </a>
            )}
            <button
              type="button"
              className={`${estilos.boton} ${estilos.peligroSuave}`}
              onClick={() => setEliminando(true)}
            >
              Eliminar obra…
            </button>
          </section>
        )}

        <div className={propios.barra}>
          {errorDeSesion && !aviso && <Aviso aviso={{ tipo: 'sesion', mensaje: '' }} nuevaPestana />}
          <Aviso aviso={aviso} nuevaPestana />
          <div className={propios.botones}>
            <Link className={estilos.boton} href="/panel">
              Cancelar
            </Link>
            <button type="submit" className={`${estilos.boton} ${estilos.principal}`} disabled={bloqueado}>
              {bloqueado ? 'Guardando…' : 'Guardar obra'}
            </button>
          </div>
        </div>
      </form>

      <Dialogo
        abierto={destino !== null}
        onCerrar={seguirEditando}
        titulo="¿Salir sin guardar?">
        <p>Hiciste cambios que todavía no se guardaron. Si salís ahora, se pierden.</p>
        <div className={propios.accionesDialogo}>
          <button
            type="button"
            className={`${estilos.boton} ${estilos.principal}`}
            onClick={seguirEditando}
            data-enfocar
          >
            Seguir editando
          </button>
          <button
            type="button"
            className={`${estilos.boton} ${estilos.peligroSuave}`}
            onClick={() => destino && irA(destino)}
          >
            Salir sin guardar
          </button>
        </div>
      </Dialogo>

      {obra && (
        <DialogoEliminar
          obra={{ id: obra.id, titulo: obra.titulo, visible: guardado.valores.visible }}
          abierto={eliminando}
          onCerrar={() => setEliminando(false)}
          onOcultada={() => {
            setValores((v) => ({ ...v, visible: false }))
            setGuardado((g) => ({ ...g, valores: { ...g.valores, visible: false } }))
          }}
          onEliminada={() => {
            saliendo.current = true
            setEliminando(false)
            void atras.liberar().then(() => router.push('/panel?aviso=eliminada'))
          }}
        />
      )}
    </>
  )
}
