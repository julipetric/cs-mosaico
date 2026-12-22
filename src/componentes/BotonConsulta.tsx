import { canalConsulta, enlaceConsulta, textoConsultaGeneral } from '@/dominio/contacto'
import { datosPendientes, textoBoton, type Obra } from '@/dominio/obra'
import { numeroWhatsapp, urlSitio } from '@/sitio'
import { IconoCanal } from './IconoCanal'
import estilos from './BotonConsulta.module.css'

interface Props {
  /** Obra consultada: el mensaje la nombra y el botón dice lo que corresponde a su estado. */
  obra?: Pick<
    Obra,
    'titulo' | 'estado' | 'precio' | 'slug' | 'medidas' | 'tiempoEncargo' | 'categoria'
  >
  /** Consulta por un trabajo a medida. */
  encargo?: boolean
  /** `cobalto` es para los campos amarillos, donde el ámbar no se distingue. */
  variante?: 'ambar' | 'cobalto'
  /** En pantallas angostas muestra el canal sólo con su logo. */
  breve?: boolean
  className?: string
}

/**
 * Botón que abre la consulta con Ceci en la misma pestaña. El número se lee acá, en el
 * servidor: sin número, el botón lleva al mensaje directo de Instagram y su texto lo dice. El
 * logo del canal anticipa qué aplicación se abre también cuando el texto habla sólo de la obra.
 */
export function BotonConsulta({
  obra,
  encargo = false,
  variante = 'ambar',
  breve = false,
  className,
}: Props) {
  const numero = numeroWhatsapp()
  const href = enlaceConsulta({
    numero,
    encargo,
    obra: obra && {
      titulo: obra.titulo,
      estado: obra.estado,
      precio: obra.precio,
      pendientes: datosPendientes(obra),
      url: `${urlSitio()}/obras/${obra.slug}`,
    },
  })
  const texto = obra ? textoBoton(obra.estado) : textoConsultaGeneral(numero, encargo)
  const canal = canalConsulta(numero)
  const final = ` por ${canal}`
  const clases = [estilos.boton, estilos[variante], className]
  return (
    <a className={clases.filter(Boolean).join(' ')} href={href}>
      <IconoCanal canal={canal} className={estilos.icono} />
      {breve && texto.endsWith(final) ? (
        <span>
          {texto.slice(0, -final.length)}
          <span className={estilos.canal}>{final}</span>
        </span>
      ) : (
        texto
      )}
    </a>
  )
}
