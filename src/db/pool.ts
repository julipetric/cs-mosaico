/** Lo mínimo que se le pide al pool: emitir eventos. */
interface Emisor {
  on(evento: 'error', escucha: (error: Error) => void): unknown
}

/** Conexiones ociosas que se cierran a los 10 s, antes de que Neon las corte por su lado. */
export const OCIOSA_MS = 10_000

/** Espera máxima para abrir una conexión nueva. */
export const CONEXION_MS = 10_000

/**
 * Neon corta las conexiones ociosas al suspender el cómputo o congelar la instancia. El pool
 * emite `error` por cada una y, sin escucha, Node lo trata como excepción no capturada y
 * termina el proceso. El pool descarta la conexión caída y abre otra en el próximo uso; acá
 * sólo se deja constancia, sin la cadena de conexión.
 */
export function registrarErroresDelPool(pool: Emisor): void {
  pool.on('error', (error) => {
    const codigo = (error as { code?: unknown }).code
    console.error(
      `Conexión a la base cortada (${error.name}${typeof codigo === 'string' ? ` ${codigo}` : ''}).`,
    )
  })
}
