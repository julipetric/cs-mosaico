import type { Estado } from './obra'

const ENLACE_INSTAGRAM = 'https://ig.me/m/cecischaller.mosaico'

/** Dígitos del número de contacto; vacío cuando no hay número configurado. */
function digitosDe(numero: string | undefined): string {
  return (numero ?? '').replace(/\D/g, '')
}

/**
 * Canal al que llevan las consultas: WhatsApp con número configurado, Instagram sin él. Los
 * textos visibles que nombran el canal lo toman de acá para no prometer WhatsApp si no hay.
 */
export function canalConsulta(numero: string | undefined): 'WhatsApp' | 'Instagram' {
  return digitosDe(numero) === '' ? 'Instagram' : 'WhatsApp'
}

/** Texto del botón de consulta general (`encargo` falso) o de encargo, según el canal. */
export function textoConsultaGeneral(numero: string | undefined, encargo = false): string {
  const canal = canalConsulta(numero)
  return encargo ? `Contame tu idea por ${canal}` : `Escribime por ${canal}`
}

/** Qué pasa al tocar el botón de una obra; sólo WhatsApp admite el mensaje precargado. */
export function notaConsulta(numero: string | undefined): string {
  return canalConsulta(numero) === 'WhatsApp'
    ? 'Se abre WhatsApp con el mensaje ya escrito.'
    : 'Se abre un mensaje directo en Instagram.'
}

interface ObraConsultada {
  titulo: string
  estado: Estado
  /** Sin precio cargado, el mensaje lo pregunta. */
  precio: number | null
  /** Otros datos que la ficha no muestra y el mensaje pregunta. */
  pendientes?: { medidas: boolean; tiempo: boolean }
  url: string
}

/** Pedido que nace mirando una categoría: "vi «Guardianes»… y quería algo en otro tamaño". */
interface PedidoDeCategoria {
  categoria: string
  pedido: string
}

/**
 * Enlace de consulta a WhatsApp. Sin número configurado, todas las consultas van al
 * mensaje directo de Instagram, que no admite texto precargado.
 */
export function enlaceConsulta(p: {
  numero?: string
  obra?: ObraConsultada
  encargo?: boolean
  interes?: PedidoDeCategoria
}): string {
  const digitos = digitosDe(p.numero)
  if (digitos === '') return ENLACE_INSTAGRAM
  const texto = mensajeConsulta(p)
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`
}

function mensajeConsulta({
  obra,
  encargo,
  interes,
}: {
  obra?: ObraConsultada
  encargo?: boolean
  interes?: PedidoDeCategoria
}): string {
  if (interes) return `Hola Ceci, vi «${interes.categoria}» en tu página y ${interes.pedido}.`
  if (encargo) return 'Hola Ceci, tengo una idea para un mosaico y quería contártela.'
  if (!obra) return 'Hola Ceci, vi tu página y quería consultarte.'
  const { titulo, url } = obra
  const pregunta = preguntaDe(obra)
  switch (obra.estado) {
    case 'disponible':
      return pregunta
        ? `Hola Ceci, me gustó «${titulo}». ${pregunta} ${url}`
        : `Hola Ceci, quería consultarte por «${titulo}»: ${url}`
    case 'por_encargo':
      if (!pregunta) return `Hola Ceci, me gustaría encargarte una obra como «${titulo}»: ${url}`
      return obra.precio === null
        ? `Hola Ceci, me gustó «${titulo}». ${pregunta} ${url}`
        : `Hola Ceci, me gustaría encargarte una obra como «${titulo}». ${pregunta} ${url}`
    case 'vendida':
      return `Hola Ceci, me gustó «${titulo}» y quería algo parecido: ${url}`
  }
}

/** Pregunta por el precio, las medidas y el tiempo que la ficha no muestra; `null` si están todos. */
function preguntaDe({ estado, precio, pendientes }: ObraConsultada): string | null {
  const cosas = [precio === null && 'qué precio', pendientes?.medidas && 'qué medidas'].filter(Boolean)
  const verbo = estado === 'por_encargo' ? 'tendría una así' : 'tiene'
  const partes = [
    cosas.length > 0 && `${cosas.join(' y ')} ${verbo}`,
    pendientes?.tiempo && 'cuánto tarda',
  ].filter((parte) => typeof parte === 'string')
  if (partes.length === 0) return null
  const pregunta = partes.join(' y ')
  return `¿${pregunta[0].toUpperCase()}${pregunta.slice(1)}?`
}
