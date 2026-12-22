# csmosaico

Catálogo web de las obras en mosaico de Ceci Schaller. Muestra las piezas por categoría y
permite consultar por WhatsApp por una obra o por un trabajo a pedido. Un panel privado
(`/panel`) le permite a Ceci cargar obras, cambiar precios y estados, y ocultarlas, desde el
celular.

Next.js 16 (App Router), React 19, TypeScript, Drizzle ORM, CSS Modules. En producción: Vercel,
Neon (Postgres) y Vercel Blob (fotos). En local no hace falta ningún servicio: la base es PGlite
en `.datos-locales/` y las fotos van a `public/_local/`.

## Correr en local

```bash
npm install
npm run dev
```

Abre en http://localhost:3000. Sin variables de entorno el sitio arranca con la base y las fotos
locales, vacías. Para tener datos de ejemplo:

```bash
npm run cargar
```

Carga las obras de `datos/obras.json` con las fotos de `fotos-originales/drive/` (esa carpeta no
está en el repo). Es repetible: no duplica lo ya cargado ni repone lo que se eliminó.

Para entrar al panel en local hace falta una clave y un secreto de sesión. `npm run clave --
--local` pide la clave y guarda `CLAVE_HASH` y `SECRETO_SESION` en `.env.local`, que Git ignora.

## Pruebas

```bash
npm test            # Vitest, sobre PGlite en memoria
npm run lint
npx tsc --noEmit
npm run build
```

## Variables de entorno

`.env.example` lista los nombres; los valores van en Vercel (Settings > Environment Variables) o,
en local, en `.env.local`. Nunca se suben al repo.

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Cadena de conexión de Neon. Sin ella se usa la base local. |
| `BLOB_READ_WRITE_TOKEN` | Token de Vercel Blob para las fotos. Sin él se guardan en disco. Debe estar definida junto con `DATABASE_URL` o ninguna de las dos. |
| `CLAVE_HASH` | Hash de la clave del panel. Lo genera `npm run clave`; la clave no se guarda. |
| `SECRETO_SESION` | Secreto (32 caracteres o más) con el que se firma la cookie de sesión del panel. |
| `WHATSAPP_NUMERO` | Número al que llegan las consultas, con código de país y sin `+`, espacios ni guiones. |
| `URL_SITIO` | Dirección pública del sitio, sin barra final. Se usa en enlaces absolutos (mensajes de consulta, metadatos). Si falta se usa el dominio de producción de Vercel. |
| `INDEXAR` | Con el valor `si` los buscadores pueden indexar el sitio. Con cualquier otro valor, o sin definir, todo sale con `noindex`. |

## Publicar

El orden es: migrar, cargar, publicar.

1. Aplicar las migraciones, con la `DATABASE_URL` del entorno que se va a publicar en el
   entorno de la terminal:
   ```bash
   npm run db:migrar
   ```
   Las migraciones nuevas se generan con `npm run db:generar` y se versionan en `drizzle/`.
   El build consulta la base para prerenderizar las páginas, así que falla si todavía no tiene
   las tablas. Vale para producción y para las previews: cada una tiene su propia base y
   necesita sus migraciones antes del primer build.
2. Cargar las obras, con `DATABASE_URL` y `BLOB_READ_WRITE_TOKEN` del mismo entorno:
   ```bash
   npm run cargar              # ensayo: muestra el destino y las obras pendientes, no escribe
   npm run cargar -- --confirmar
   ```
   El comando se niega si sólo una de las dos variables está definida.
3. Publicar: hacer push a `main` y Vercel construye y publica solo. La carga no puede
   invalidar la caché del sitio, que se renueva al construir, al guardar desde el panel y, con
   visitas, cerca de una vez por hora. Tras cualquier carga posterior hay que volver a publicar
   para que se vea enseguida.

La región de las funciones es `gru1` (São Paulo, `vercel.json`), la misma que la base.

## Mantenimiento

**Cambiar la clave del panel.** `npm run clave` pide la clave nueva dos veces y la guarda como
`CLAVE_HASH` en producción (requiere la CLI de Vercel y el proyecto vinculado con `vercel
link`). Después hay que volver a publicar: al aplicarse se cierran las sesiones abiertas.

**Cambiar el número de WhatsApp.** Editar `WHATSAPP_NUMERO` en Vercel y volver a publicar.

**Activar la indexación.** Definir `INDEXAR=si` en Vercel y volver a publicar: el valor se lee al
construir.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/app/(sitio)/` | Sitio público: inicio, obras, ficha |
| `src/app/panel/` | Panel privado: ingreso, lista, editor, categorías |
| `src/componentes/` | Piezas visuales del sitio |
| `src/dominio/` | Tipos y reglas puras: obra, precio, slug, contacto |
| `src/db/` | Esquema, conexión y consultas |
| `src/fotos/` | Procesado de fotos y almacenes (Blob y disco) |
| `src/sesion/` | Clave, cookie, límite de intentos y guardia |
| `src/carga/` | Lógica de la carga inicial |
| `scripts/` | `clave.ts`, `cargar.ts`, `migrar.ts`, `planilla.ts`; `fotos-sitio.ts`, `guarda.ts` y `textura-pastina.ts` generan las imágenes de `public/sitio/` |
| `datos/obras.json` | Fichas de la carga inicial |
| `drizzle/` | Migraciones de la base |
| `pruebas/` | Vitest, con la misma estructura que `src/` |
| `docs/` | Diseño, plan y guía del panel para Ceci (`docs/guia-panel.md`) |
| `DESIGN.md` | Sistema visual del sitio público: colores, tipografía, cortes y componentes |
