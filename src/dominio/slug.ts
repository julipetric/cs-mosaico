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
