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
  url: string
}

/**
 * Enlace de consulta a WhatsApp. Sin número configurado, todas las consultas van al
 * mensaje directo de Instagram, que no admite texto precargado.
 */
export function enlaceConsulta(p: {
  numero?: string
  obra?: ObraConsultada
  encargo?: boolean
}): string {
  const digitos = digitosDe(p.numero)
  if (digitos === '') return ENLACE_INSTAGRAM
  const texto = mensajeConsulta(p)
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`
}

function mensajeConsulta({ obra, encargo }: { obra?: ObraConsultada; encargo?: boolean }): string {
  if (encargo) return 'Hola Ceci, tengo una idea para un mosaico y quería contártela.'
  if (!obra) return 'Hola Ceci, vi tu página y quería consultarte.'
  switch (obra.estado) {
    case 'disponible':
      return obra.precio === null
        ? `Hola Ceci, me gustó «${obra.titulo}». ¿Qué precio tiene? ${obra.url}`
        : `Hola Ceci, quería consultarte por «${obra.titulo}»: ${obra.url}`
    case 'por_encargo':
      return obra.precio === null
        ? `Hola Ceci, me gustó «${obra.titulo}». ¿Qué precio tendría una así? ${obra.url}`
        : `Hola Ceci, me gustaría encargarte una obra como «${obra.titulo}»: ${obra.url}`
    case 'vendida':
      return `Hola Ceci, me gustó «${obra.titulo}» y quería algo parecido: ${obra.url}`
  }
}
