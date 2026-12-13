import type { Estado } from './obra'

const NUMERO_INSTAGRAM = 'https://ig.me/m/cecischaller.mosaico'

interface ObraConsultada {
  titulo: string
  estado: Estado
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
  const digitos = (p.numero ?? '').replace(/\D/g, '')
  if (digitos === '') return NUMERO_INSTAGRAM
  const texto = mensajeConsulta(p)
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`
}

function mensajeConsulta({ obra, encargo }: { obra?: ObraConsultada; encargo?: boolean }): string {
  if (encargo) return 'Hola Ceci, tengo una idea para un mosaico y quería contártela.'
  if (!obra) return 'Hola Ceci, vi tu página y quería consultarte.'
  switch (obra.estado) {
    case 'disponible':
      return `Hola Ceci, quería consultarte por «${obra.titulo}»: ${obra.url}`
    case 'por_encargo':
      return `Hola Ceci, me gustaría encargarte una obra como «${obra.titulo}»: ${obra.url}`
    case 'vendida':
      return `Hola Ceci, me gustó «${obra.titulo}» y quería algo parecido: ${obra.url}`
  }
}
