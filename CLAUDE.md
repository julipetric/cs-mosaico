# csmosaico

Catálogo web de las obras en mosaico de Ceci Schaller, con un panel privado (`/panel`) para
que ella cargue obras, precios y estados desde el celular. Next.js 16 (App Router), React 19,
TypeScript, Drizzle ORM, CSS Modules. Producción: Vercel + Neon + Vercel Blob.
`README.md` tiene la guía completa (variables, publicación, mantenimiento) y `PRODUCT.md` el
contexto de producto y de usuarios.

## Comandos

```bash
npm run dev          # http://localhost:3000
npm test             # Vitest sobre PGlite en memoria
npm run lint
npx tsc --noEmit
npm run build
npm run cargar       # carga datos/obras.json (necesita fotos-originales/, que no está en el repo)
```

Antes de dar un cambio por terminado: `npm test`, `npm run lint` y `npx tsc --noEmit`.

## Entorno local

- Sin variables de entorno el sitio usa una base PGlite en `.datos-locales/` y guarda las fotos
  en `public/_local/`. No hace falta ningún servicio externo.
- `.env.local` guarda `CLAVE_HASH` y `SECRETO_SESION` para entrar al panel en local. Git lo
  ignora; `npm run clave -- --local` lo regenera.
- `DATABASE_URL` y `BLOB_READ_WRITE_TOKEN` van juntas o ninguna. No definirlas en local: apuntarían
  a producción.

## Worktrees (Orca)

`orca.yaml` define el setup de cada worktree nuevo: `scripts/preparar-worktree.mjs` copia
`.env.local` del checkout principal y corre `npm ci`. Cada worktree tiene su propia base local y
sus propias fotos, vacías al crearse; `npm run cargar` las llena si hay `fotos-originales/`.

## Estructura

- `src/app/(sitio)/` sitio público; `src/app/panel/` panel privado.
- `src/dominio/` tipos y reglas puras; `src/db/` esquema, conexión y consultas.
- `src/fotos/`, `src/sesion/`, `src/carga/`, `src/componentes/`.
- `drizzle/` migraciones versionadas (`npm run db:generar`).
- `pruebas/` refleja la estructura de `src/`.

## Convenciones

- El código, los nombres y los textos están en español.
- Los comentarios documentan la regla y su motivo, no el historial de cambios.
