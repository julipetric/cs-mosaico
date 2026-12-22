import { canalConsulta, enlaceConsulta, textoConsultaGeneral } from '@/dominio/contacto'
import { textoBoton, type Obra } from '@/dominio/obra'
import { numeroWhatsapp, urlSitio } from '@/sitio'
import { IconoCanal } from './IconoCanal'
import estilos from './BotonConsulta.module.css'

interface Props {
  /** Obra consultada: el mensaje la nombra y el botón dice lo que corresponde a su estado. */
  obra?: Pick<Obra, 'titulo' | 'estado' | 'slug'>
  /** Consulta por un trabajo a medida. */
  encargo?: boolean
  /**
   * `pizarra` es para campos turquesa, donde el ámbar no se distingue. `secundaria` es para el
   * fondo de pizarra, cuando la acción principal de la página es otra.
   */
  variante?: 'ambar' | 'pizarra' | 'secundaria'
  className?: string
}

/**
 * Botón que abre la consulta con Ceci en la misma pestaña. El número se lee acá, en el
 * servidor: sin número, el botón lleva al mensaje directo de Instagram y su texto lo dice. El
 * logo del canal anticipa qué aplicación se abre también cuando el texto habla sólo de la obra.
 */
export function BotonConsulta({ obra, encargo = false, variante = 'ambar', className }: Props) {
  const numero = numeroWhatsapp()
  const href = enlaceConsulta({
    numero,
    encargo,
    obra: obra && {
      titulo: obra.titulo,
      estado: obra.estado,
      url: `${urlSitio()}/obras/${obra.slug}`,
    },
  })
  const texto = obra ? textoBoton(obra.estado) : textoConsultaGeneral(numero, encargo)
  const clases = [
    estilos.boton,
    estilos[variante],
    className,
  ]
  return (
    <a className={clases.filter(Boolean).join(' ')} href={href}>
      <IconoCanal canal={canalConsulta(numero)} className={estilos.icono} />
      {texto}
    </a>
  )
}
