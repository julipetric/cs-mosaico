'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import { etiquetaEstado, type Estado } from '@/dominio/obra'
import { formatearPrecio } from '@/dominio/precio'
import { guardarEstado, guardarVisible, venderUnaObra } from '../acciones'
import type { ObraDeLista } from '../buscar'
import estilos from '../panel.module.css'
import { useAccion } from '../useAccion'
import { Aviso } from './Aviso'
import { DialogoEliminar } from './DialogoEliminar'
import { DialogoPrecio } from './DialogoPrecio'
import propios from './Lista.module.css'

const ESTADOS: { valor: Estado; texto: string }[] = [
  { valor: 'disponible', texto: 'Disponible' },
  { valor: 'por_encargo', texto: 'Por encargo' },
  { valor: 'vendida', texto: 'Vendida' },
]

/** Cómo se ve el precio en la lista. Una obra vendida lo conserva aunque la página no lo muestre. */
function textoDePrecio(o: ObraDeLista): string {
  if (o.precio === null) return o.estado === 'vendida' ? 'Sin precio' : 'Precio a consultar'
  const monto = formatearPrecio(o.precio)
  return o.estado === 'por_encargo' ? `desde ${monto}` : monto
}

interface Props {
  obra: ObraDeLista
  /** Se llama con el título cuando la obra ya quedó eliminada. */
  onEliminada: (titulo: string) => void
}

/**
 * Una obra de la lista. La fila lleva lo que se mira siempre y la acción más frecuente
 * («Se vendió una»); el resto está en el área desplegable, con «Eliminar» aparte y lejos de
 * los demás botones.
 */
export function FilaObra({ obra, onEliminada }: Props) {
  const idMas = useId()
  const [abierta, setAbierta] = useState(false)
  const [dialogo, setDialogo] = useState<'precio' | 'eliminar' | null>(null)
  const { pendiente, aviso, ejecutar, mostrar } = useAccion()

  const clases = [propios.fila, obra.visible ? '' : propios.filaOculta].join(' ')

  return (
    <li className={clases}>
      <div className={propios.principal}>
        {obra.foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada de 480 px
          <img className={propios.miniatura} src={obra.foto.url} alt={obra.foto.alt} width={72} height={72} loading="lazy" />
        ) : (
          <div className={propios.miniatura} aria-hidden="true" />
        )}
        <div className={propios.datos}>
          <h2 className={propios.titulo}>
            <Link href={`/panel/obras/${obra.id}`}>{obra.titulo}</Link>
          </h2>
          <p className={propios.linea}>
            <span className={`${propios.estado} ${propios[obra.estado]}`}>{etiquetaEstado(obra)}</span>
            {!obra.visible && <span className={propios.oculta}>Oculta</span>}
          </p>
          <p className={obra.estado === 'vendida' ? propios.precioSuave : propios.precio}>
            {textoDePrecio(obra)}
          </p>
        </div>
      </div>

      <div className={propios.barra}>
        {obra.estado === 'disponible' && (
          <button
            type="button"
            className={`${estilos.boton} ${estilos.principal}`}
            disabled={pendiente}
            onClick={() => ejecutar(() => venderUnaObra(obra.id))}
          >
            {pendiente ? 'Anotando…' : 'Se vendió una'}
          </button>
        )}
        <button
          type="button"
          className={estilos.boton}
          aria-expanded={abierta}
          aria-controls={idMas}
          onClick={() => setAbierta(!abierta)}
        >
          {abierta ? 'Menos opciones' : 'Más opciones'}
        </button>
      </div>

      {/* Las regiones en vivo existen antes que su contenido, así el lector anuncia cada aviso una sola vez. */}
      <div role="status" className={propios.avisos}>
        {aviso?.tipo === 'ok' && <Aviso aviso={aviso} enRegion />}
      </div>
      <div role="alert" className={propios.avisos}>
        {aviso && aviso.tipo !== 'ok' && <Aviso aviso={aviso} enRegion />}
      </div>

      <div id={idMas} className={propios.mas} hidden={!abierta}>
        <button type="button" className={estilos.boton} onClick={() => setDialogo('precio')}>
          Cambiar el precio
        </button>

        <fieldset className={propios.grupo}>
          <legend>Estado</legend>
          <div className={propios.opciones}>
            {ESTADOS.map((e) => (
              <button
                key={e.valor}
                type="button"
                className={`${estilos.boton} ${obra.estado === e.valor ? propios.elegido : ''}`}
                aria-pressed={obra.estado === e.valor}
                disabled={pendiente}
                onClick={() =>
                  obra.estado !== e.valor &&
                  ejecutar(
                    () => guardarEstado(obra.id, e.valor),
                    (r) => r.ok && mostrar({ tipo: 'ok', mensaje: `Ahora figura como «${e.texto}».` }),
                  )
                }
              >
                {e.texto}
              </button>
            ))}
          </div>
        </fieldset>

        <button
          type="button"
          className={estilos.boton}
          disabled={pendiente}
          onClick={() =>
            ejecutar(
              () => guardarVisible(obra.id, !obra.visible),
              (r) =>
                r.ok &&
                mostrar({
                  tipo: 'ok',
                  mensaje: obra.visible ? 'Quedó oculta de la página.' : 'Ahora se ve en la página.',
                }),
            )
          }
        >
          {obra.visible ? 'Ocultar de la página' : 'Mostrar en la página'}
        </button>

        <Link className={estilos.boton} href={`/panel/obras/${obra.id}`}>
          Editar
        </Link>

        <div className={propios.peligroZona}>
          <button
            type="button"
            className={`${estilos.boton} ${estilos.peligroSuave}`}
            style={{ width: '100%' }}
            onClick={() => setDialogo('eliminar')}
          >
            Eliminar esta obra…
          </button>
        </div>
      </div>

      <DialogoPrecio
        obra={obra}
        abierto={dialogo === 'precio'}
        onCerrar={() => setDialogo(null)}
        onGuardado={() => mostrar({ tipo: 'ok', mensaje: 'Precio guardado.' })}
      />
      <DialogoEliminar
        obra={obra}
        abierto={dialogo === 'eliminar'}
        onCerrar={() => setDialogo(null)}
        onEliminada={() => {
          setDialogo(null)
          onEliminada(obra.titulo)
        }}
      />
    </li>
  )
}
