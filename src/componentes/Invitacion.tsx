import { BotonConsulta } from './BotonConsulta'
import estilos from './Invitacion.module.css'

/** Cierre de las páginas del catálogo: quien no encontró su pieza le cuenta la idea a Ceci. */
export function Invitacion() {
  return (
    <section className={estilos.invitacion} aria-labelledby="titulo-invitacion">
      <div className={estilos.cuerpo}>
        <h2 id="titulo-invitacion">¿No encontraste lo que imaginabas?</h2>
        <div className={estilos.texto}>
          <p>Contame tu idea y la hacemos mosaico.</p>
          <BotonConsulta encargo variante="pizarra" />
        </div>
      </div>
    </section>
  )
}
