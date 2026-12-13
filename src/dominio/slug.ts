/**
 * Minúsculas sin tildes, con guiones donde haya cualquier otra cosa que letra o número.
 * Se calcula una sola vez al crear la obra: el slug queda fijo para que los enlaces no se rompan.
 */
export function crearSlug(titulo: string): string {
  return titulo
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const FORMA_DE_SLUG = /^[a-z0-9-]+$/

/** Si el texto puede ser un slug: lo que llega por la dirección se descarta antes de consultar. */
export function esSlugValido(valor: string): boolean {
  return FORMA_DE_SLUG.test(valor)
}
