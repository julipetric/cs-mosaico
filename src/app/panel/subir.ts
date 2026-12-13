/** Lo que el editor necesita de una foto ya subida. */
export interface FotoSubida {
  id: string
  url480: string
  ancho: number
  alto: number
}

/** La subida falló; `sesion` indica que hay que volver a entrar antes de reintentar. */
export class ErrorDeSubida extends Error {
  constructor(
    mensaje: string,
    readonly sesion = false,
  ) {
    super(mensaje)
    this.name = 'ErrorDeSubida'
  }
}

const SIN_CONEXION = 'No hay conexión. Revisá tu internet y reintentá.'
const FALLO_GENERAL = 'No se pudo subir la foto. Reintentá.'

/**
 * Sube una foto a `/panel/fotos` y avisa el avance (0 a 100) a medida que sale del
 * dispositivo. Usa XMLHttpRequest porque `fetch` no informa el progreso de la subida.
 */
export function subirFoto(foto: Blob, alAvanzar: (porcentaje: number) => void): Promise<FotoSubida> {
  return new Promise((resolver, rechazar) => {
    const pedido = new XMLHttpRequest()
    pedido.open('POST', '/panel/fotos')
    pedido.responseType = 'json'
    pedido.timeout = 120_000
    pedido.upload.onprogress = (e) => {
      if (e.lengthComputable) alAvanzar(Math.min(99, Math.round((e.loaded / e.total) * 100)))
    }
    pedido.onerror = () => rechazar(new ErrorDeSubida(SIN_CONEXION))
    pedido.ontimeout = () => rechazar(new ErrorDeSubida(SIN_CONEXION))
    pedido.onload = () => {
      const cuerpo = pedido.response as { mensaje?: unknown } | null
      if (pedido.status === 200 && cuerpo && typeof (cuerpo as { id?: unknown }).id === 'string') {
        resolver(cuerpo as unknown as FotoSubida)
        return
      }
      const mensaje = typeof cuerpo?.mensaje === 'string' ? cuerpo.mensaje : FALLO_GENERAL
      rechazar(new ErrorDeSubida(mensaje, pedido.status === 401))
    }
    const datos = new FormData()
    datos.append('foto', foto, 'foto.jpg')
    pedido.send(datos)
  })
}
