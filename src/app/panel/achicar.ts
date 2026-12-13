/** El navegador no pudo leer el archivo como imagen. */
export class ImagenIlegible extends Error {
  constructor() {
    super('El navegador no pudo leer la imagen')
    this.name = 'ImagenIlegible'
  }
}

export const LADO_MAXIMO = 2000
/** Lo que el servidor acepta por foto. */
export const BYTES_MAXIMOS = 4 * 1024 * 1024
const CALIDAD_INICIAL = 0.85
const CALIDADES_MENORES = [0.75, 0.65, 0.55, 0.45]
const REDUCCION_EXTRA = 0.8

/** Tamaño final con el lado mayor a lo sumo `maximo`, conservando la proporción y sin agrandar. */
export function dimensionesAchicadas(ancho: number, alto: number, maximo: number = LADO_MAXIMO) {
  const escala = Math.min(1, maximo / Math.max(ancho, alto))
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) }
}

interface Fuente {
  imagen: CanvasImageSource
  ancho: number
  alto: number
  liberar: () => void
}

/** Decodifica aplicando la orientación EXIF, para que la foto vertical del celular quede derecha. */
async function abrir(archivo: File): Promise<Fuente> {
  try {
    const bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
    return { imagen: bitmap, ancho: bitmap.width, alto: bitmap.height, liberar: () => bitmap.close() }
  } catch {
    // Navegadores sin esa opción: el elemento <img> aplica la orientación EXIF por su cuenta.
  }
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    if (img.naturalWidth === 0) throw new ImagenIlegible()
    return {
      imagen: img,
      ancho: img.naturalWidth,
      alto: img.naturalHeight,
      liberar: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new ImagenIlegible()
  }
}

function aBlob(lienzo: HTMLCanvasElement, calidad: number): Promise<Blob> {
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new ImagenIlegible())), 'image/jpeg', calidad),
  )
}

/**
 * Reduce la foto a 2000 px de lado mayor y la convierte en JPEG de calidad 0,85, con blanco
 * detrás de las transparencias. Si el resultado supera los 4 MB baja la calidad y, si hace
 * falta, el tamaño. Libera la memoria de la imagen decodificada al terminar.
 */
export async function achicar(archivo: File): Promise<Blob> {
  const fuente = await abrir(archivo)
  const lienzo = document.createElement('canvas')
  try {
    let { ancho, alto } = dimensionesAchicadas(fuente.ancho, fuente.alto)
    for (;;) {
      lienzo.width = ancho
      lienzo.height = alto
      const contexto = lienzo.getContext('2d')
      if (!contexto) throw new ImagenIlegible()
      contexto.fillStyle = '#ffffff'
      contexto.fillRect(0, 0, ancho, alto)
      contexto.drawImage(fuente.imagen, 0, 0, ancho, alto)
      for (const calidad of [CALIDAD_INICIAL, ...CALIDADES_MENORES]) {
        const blob = await aBlob(lienzo, calidad)
        if (blob.size <= BYTES_MAXIMOS) return blob
      }
      if (Math.max(ancho, alto) < 400) throw new ImagenIlegible()
      ancho = Math.round(ancho * REDUCCION_EXTRA)
      alto = Math.round(alto * REDUCCION_EXTRA)
    }
  } finally {
    fuente.liberar()
    lienzo.width = 0
    lienzo.height = 0
  }
}
