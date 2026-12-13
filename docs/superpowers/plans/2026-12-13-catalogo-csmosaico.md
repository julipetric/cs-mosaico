# Catálogo csmosaico: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar el catálogo de mosaicos de Ceci Schaller, con consulta por WhatsApp y un panel para mantenerlo.

**Architecture:** Una app Next.js con dos zonas: el sitio público, cacheado por etiqueta, y `/panel`, protegido por sesión. Las reglas viven en `src/dominio` sin dependencias de framework. Base y fotos tienen un adaptador de producción (Neon, Vercel Blob) y uno local (PGlite, carpeta en disco), elegidos por variables de entorno.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript estricto, CSS Modules, Drizzle ORM, Neon, PGlite, Vercel Blob, sharp, jose, zod, Vitest, Vercel Analytics.

**Spec:** `docs/superpowers/specs/2026-12-13-catalogo-csmosaico-design.md`. Hechos del producto: `PRODUCT.md`.

## Global Constraints

- Interfaz, código de dominio, comentarios y commits en español; textos visibles en rioplatense y primera persona.
- Los comentarios documentan la regla vigente y su motivo. Nunca narran cambios ni contrastan con alternativas.
- Textos de portada, Ceci y encargos: los de la sección "Textos" del spec, sin variaciones.
- Ninguna credencial, foto original ni número de teléfono entra al repo, que es público.
- Colores: pizarra `#2b3336`, texto `#eef2f2`, cobalto `#1b4db3`, turquesa `#2a9fb0`, ámbar `#f3a53c`, celeste `#8fd6e0`; terracota `#e0623a` y petróleo `#0d6f78` sólo en la guarda.
- Tipografías con `next/font/google`: Grenze (títulos) y Rosario (textos).
- Contraste AA, uso completo con teclado, `prefers-reduced-motion` respetado.
- Precios en pesos argentinos enteros, formato `$ 45.000`.
- Next.js 16 difiere de versiones previas: consultar `node_modules/next/dist/docs/` antes de usar caché, proxy, cookies o imágenes.
- Antes de cada commit pasan `npm test`, `npm run lint` y `npx tsc --noEmit`.
- Commits terminados en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Ceci escribe el precio como "45.000" o "$ 45.000": se guarda 45000, no 45 (Tarea 1).
2. Foto vertical del celular con orientación EXIF: se publica derecha y sin metadatos (Tarea 3).
3. Doble toque en "Se vendió una" con stock 1: queda Vendida una sola vez, sin stock negativo ni error (Tarea 2).
4. Dos obras con el mismo título: cada una tiene su enlace, la segunda con `-2` (Tarea 2).
5. La sesión vence mientras Ceci edita: lo escrito sigue en pantalla y el aviso indica cómo volver a entrar (Tarea 9).

## Estructura

| Ruta | Responsabilidad |
|---|---|
| `src/dominio/` | Tipos y reglas puras: obra, precio, slug, contacto |
| `src/db/` | Esquema, conexión y consultas |
| `src/fotos/` | Procesado con sharp y almacenes |
| `src/sesion/` | Clave, cookie, límite de intentos y guardia |
| `src/app/(sitio)/` | Inicio, obras y ficha |
| `src/app/panel/` | Ingreso, lista, editor, acciones y subida |
| `src/componentes/` | Piezas visuales del sitio |
| `scripts/` | `clave.ts`, `cargar.ts`, `planilla.ts` |
| `datos/obras.json` | Fichas de la carga inicial |
| `pruebas/` | Vitest, con la misma estructura que `src/` |

## Reparto

| Tarea | Modelo | Depende de |
|---|---|---|
| 1. Base y reglas | Haiku | – |
| 2. Datos | Sonnet | 1 |
| 3. Fotos | Haiku | 1 |
| 4. Sesión | Sonnet | 2 |
| 5. Carga inicial | Haiku | 2, 3 |
| 6. Identidad e inicio | Sonnet | 2 |
| 7. Obras y ficha | Sonnet | 6 |
| 8. Panel: ingreso y lista | Sonnet | 4 |
| 9. Panel: editor | Sonnet | 3, 8 |
| 10. Selección de fotos | Sonnet, revisa Julián | 5 |
| 11. Publicación | Hilo principal | todas |
| 12. Revisión final | Hilo principal y revisor independiente | 11 |

---

### Task 1: Base del proyecto y reglas de dominio

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`, `src/app/layout.tsx`, `src/app/(sitio)/page.tsx`
- Create: `src/dominio/obra.ts`, `src/dominio/precio.ts`, `src/dominio/slug.ts`, `src/dominio/contacto.ts`
- Test: `pruebas/dominio/*.test.ts`

**Interfaces:**
- Produces:
```ts
type Estado = 'disponible' | 'por_encargo' | 'vendida'
interface Categoria { id: string; nombre: string; slug: string }
interface Foto { id: string; orden: number; ancho: number; alto: number; url480: string; url960: string; url1800: string; alt: string | null }
interface Obra { id: string; slug: string; titulo: string; categoria: Categoria; descripcion: string | null; medidas: string | null; precio: number | null; estado: Estado; stock: number | null; destacada: boolean; visible: boolean; creadaEn: Date; fotos: Foto[] }
etiquetaEstado(o: Pick<Obra,'estado'|'stock'>): string
textoPrecio(o: Pick<Obra,'estado'|'precio'>): string | null   // null: no se muestra
textoBoton(estado: Estado): string
normalizarStock(estado: Estado, stock: number | null): number | null
venderUna(o: { estado: Estado; stock: number | null }): { estado: Estado; stock: number | null }
altDeFoto(foto: Pick<Foto,'alt'>, obra: Pick<Obra,'titulo'|'categoria'>): string
formatearPrecio(n: number): string
leerPrecio(texto: string): number | null   // vacío: null; inválido: lanza PrecioInvalido
crearSlug(titulo: string): string
enlaceConsulta(p: { numero?: string; obra?: { titulo: string; estado: Estado; url: string }; encargo?: boolean }): string
```

- [ ] **Step 1: Crear el proyecto** con Next 16, TypeScript estricto, ESLint y Vitest; alias `@/` a `src/`; scripts `dev`, `build`, `lint`, `test` (`vitest run`). `.env.example` lista sin valores: `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `CLAVE_HASH`, `SECRETO_SESION`, `WHATSAPP_NUMERO`, `URL_SITIO`, `INDEXAR`.
- [ ] **Step 2: Escribir las pruebas**

```ts
expect(etiquetaEstado({ estado: 'disponible', stock: 1 })).toBe('Disponible')
expect(etiquetaEstado({ estado: 'disponible', stock: 3 })).toBe('3 disponibles')
expect(etiquetaEstado({ estado: 'por_encargo', stock: null })).toBe('Por encargo')
expect(textoPrecio({ estado: 'disponible', precio: 45000 })).toBe('$ 45.000')
expect(textoPrecio({ estado: 'por_encargo', precio: 45000 })).toBe('desde $ 45.000')
expect(textoPrecio({ estado: 'por_encargo', precio: null })).toBe('Consultar precio')
expect(textoPrecio({ estado: 'vendida', precio: 45000 })).toBeNull()
expect(textoBoton('disponible')).toBe('Consultar por esta obra')
expect(textoBoton('por_encargo')).toBe('Encargar una así')
expect(textoBoton('vendida')).toBe('Quiero algo parecido')
expect(normalizarStock('disponible', null)).toBe(1)
expect(normalizarStock('vendida', 4)).toBeNull()
expect(venderUna({ estado: 'disponible', stock: 2 })).toEqual({ estado: 'disponible', stock: 1 })
expect(venderUna({ estado: 'disponible', stock: 1 })).toEqual({ estado: 'vendida', stock: null })
expect(venderUna({ estado: 'vendida', stock: null })).toEqual({ estado: 'vendida', stock: null })
for (const t of ['45000', '45.000', '$ 45.000', ' $45.000 ']) expect(leerPrecio(t)).toBe(45000)
expect(leerPrecio('')).toBeNull()
for (const t of ['-5', '0', 'mucho', '45,50']) expect(() => leerPrecio(t)).toThrow(PrecioInvalido)
expect(crearSlug('Ángel Guardián  N° 2')).toBe('angel-guardian-n-2')
const url = new URL(enlaceConsulta({ numero: '+54 9 343 000-0000', obra: { titulo: 'Hogar', estado: 'disponible', url: 'https://x.test/obras/hogar' } }))
expect(url.origin + url.pathname).toBe('https://wa.me/5493430000000')
expect(url.searchParams.get('text')).toBe('Hola Ceci, quería consultarte por «Hogar»: https://x.test/obras/hogar')
expect(enlaceConsulta({ obra: undefined })).toBe('https://ig.me/m/cecischaller.mosaico')
```

- [ ] **Step 3: Verificar que fallan** con `npm test`. Esperado: FAIL por módulos inexistentes.
- [ ] **Step 4: Implementar las funciones.** Mensajes restantes: por encargo, "Hola Ceci, me gustaría encargarte una obra como «X»: url"; vendida, "Hola Ceci, me gustó «X» y quería algo parecido: url"; encargo, "Hola Ceci, tengo una idea para un mosaico y quería contártela."; sin obra, "Hola Ceci, vi tu página y quería consultarte."
- [ ] **Step 5: Verificar** `npm test`, `npm run lint`, `npx tsc --noEmit` y `npm run build` sin errores.
- [ ] **Step 6: Commit** `Agrega la base del proyecto y las reglas de las obras`

### Task 2: Datos

**Files:**
- Create: `src/db/esquema.ts`, `src/db/conexion.ts`, `src/db/obras.ts`, `src/db/publico.ts`, `drizzle.config.ts`, `drizzle/` (migraciones)
- Test: `pruebas/db/obras.test.ts`, `pruebas/db/ayuda.ts`

**Interfaces:**
- Consumes: tipos y `crearSlug`, `normalizarStock`, `venderUna` de la Tarea 1.
- Produces:
```ts
obtenerDb(): Promise<Db>                        // DATABASE_URL: Neon. Sin ella: PGlite en .datos-locales/
interface DatosObra { titulo: string; categoriaId: string; descripcion: string | null; medidas: string | null; precio: number | null; estado: Estado; stock: number | null; destacada: boolean; visible: boolean; fotoIds: string[] }
crearObra(db, d: DatosObra): Promise<Obra>
editarObra(db, id: string, d: DatosObra): Promise<{ obra: Obra; fotosQuitadas: Foto[] }>
cambiarObra(db, id: string, c: Partial<Pick<Obra,'precio'|'estado'|'visible'>>): Promise<Obra>
registrarVenta(db, id: string): Promise<Obra>
eliminarObra(db, id: string): Promise<Foto[]>   // devuelve las fotos a borrar del almacén
listarParaPanel(db): Promise<Obra[]>; buscarPorId(db, id): Promise<Obra | null>
listarCategorias(db): Promise<Categoria[]>; crearCategoria(db, nombre: string): Promise<Categoria>
agregarFoto(db, f: Omit<Foto,'id'|'orden'|'alt'>): Promise<Foto>   // queda sin obra hasta guardar
quitarFotosSueltas(db, antesDe: Date): Promise<Foto[]>
// publico.ts: cacheadas con la etiqueta ETIQUETA_OBRAS = 'obras'
obrasDestacadas(): Promise<Obra[]>; obrasVisibles(categoria?: string): Promise<Obra[]>
obraPorSlug(slug: string): Promise<Obra | null>; obrasParecidas(o: Obra): Promise<Obra[]>
categoriasConObras(): Promise<Categoria[]>
```

- [ ] **Step 1: Definir el esquema**: `categorias`, `obras`, `fotos` (`obra_id` opcional), `ingresos_fallidos` (`origen`, `en`) y `cargas` (`slug` clave primaria). La migración inicial incluye las 10 categorías del spec.
- [ ] **Step 2: Escribir las pruebas** sobre PGlite en memoria, con las migraciones aplicadas en `ayuda.ts`:
  - `crea dos obras "Hogar"`: slugs `hogar` y `hogar-2`.
  - `editar el título conserva el slug`.
  - `pasar de vendida a disponible deja stock 1`; `pasar a vendida deja stock null y conserva el precio`.
  - `dos ventas simultáneas con stock 1`: `Promise.all` de dos `registrarVenta` termina en `vendida`, stock `null`, sin error.
  - `el orden de fotoIds define la principal`; una foto de otra obra en `fotoIds` lanza error.
  - `editar sin una foto la devuelve en fotosQuitadas`; `eliminar devuelve todas las fotos y borra la obra`.
  - `una obra oculta no aparece en visibles, destacadas, parecidas ni por slug`.
  - `orden de visibles`: destacadas, luego disponibles y por encargo, luego vendidas; más nuevas primero en cada grupo.
  - `destacadas devuelve como máximo 9` y `parecidas como máximo 3, sin la obra misma`.
  - `categoriasConObras omite las vacías`; `crearCategoria con nombre repetido devuelve la existente`.
- [ ] **Step 3: Verificar que fallan** con `npm test -- pruebas/db`.
- [ ] **Step 4: Implementar.** Neon con `drizzle-orm/neon-serverless` y `Pool`, que admite transacciones. La venta se resuelve con un único `UPDATE` condicionado. Las consultas públicas aceptan la conexión como parámetro interno, para probarlas sin caché. En Vercel sin `DATABASE_URL`, la conexión lanza un error que nombra la variable.
- [ ] **Step 5: Verificar** que pasan todas las pruebas.
- [ ] **Step 6: Commit** `Agrega la base de datos del catálogo`

### Task 3: Fotos

**Files:**
- Create: `src/fotos/procesar.ts`, `src/fotos/almacen.ts`
- Test: `pruebas/fotos/procesar.test.ts`, `pruebas/fotos/almacen.test.ts`

**Interfaces:**
- Produces:
```ts
class FotoInvalida extends Error {}
procesarFoto(entrada: Buffer): Promise<{ ancho: number; alto: number; tamanos: Record<480 | 960 | 1800, Buffer> }>
interface Almacen { guardar(ruta: string, datos: Buffer): Promise<string>; borrar(urls: string[]): Promise<void> }
obtenerAlmacen(): Almacen            // BLOB_READ_WRITE_TOKEN: Vercel Blob. Sin él: public/_local/
subirFoto(entrada: Buffer, almacen?: Almacen): Promise<Omit<Foto, 'id' | 'orden' | 'alt'>>
borrarFotos(fotos: Foto[], almacen?: Almacen): Promise<void>
```

- [ ] **Step 1: Escribir las pruebas**, con imágenes generadas por sharp:
  - `endereza según EXIF`: entrada 400×300 con `orientation: 6` da `ancho 300`, `alto 400`.
  - `quita los metadatos`: con EXIF de GPS en la entrada, `(await sharp(salida).metadata()).exif` es `undefined` en los tres tamaños.
  - `no agranda`: una entrada de 700 px de ancho da salidas de 480, 700 y 700.
  - `rechaza lo que no es imagen` y `rechaza más de 4 MB` con `FotoInvalida`.
  - `el almacén local guarda, devuelve /_local/… y borra`.
- [ ] **Step 2: Verificar que fallan** con `npm test -- pruebas/fotos`.
- [ ] **Step 3: Implementar** con WebP calidad 80. Rutas `obras/<uuid>/<ancho>.webp`, con caché de un año. En Vercel sin token, lanza un error que nombra la variable. Agregar `public/_local/` y `.datos-locales/` a `.gitignore`.
- [ ] **Step 4: Verificar** que pasan.
- [ ] **Step 5: Commit** `Agrega el procesado y guardado de fotos`

### Task 4: Sesión

**Files:**
- Create: `src/sesion/clave.ts`, `src/sesion/cookie.ts`, `src/sesion/limite.ts`, `src/sesion/exigir.ts`, `scripts/clave.ts`
- Test: `pruebas/sesion/*.test.ts`

**Interfaces:**
- Consumes: `Db` e `ingresos_fallidos` de la Tarea 2.
- Produces:
```ts
crearHash(clave: string): Promise<string>; verificarClave(clave: string, hash: string): Promise<boolean>
firmarSesion(ahora?: Date): Promise<string>; leerSesion(token: string, ahora?: Date): Promise<boolean>
puedeIntentar(db, origen: string, ahora: Date): Promise<boolean>
anotarFallo(db, origen: string, ahora: Date): Promise<void>; limpiarFallos(db, origen: string): Promise<void>
class SesionVencida extends Error {}
exigirSesion(): Promise<void>   // lanza SesionVencida
haySesion(): Promise<boolean>; abrirSesion(): Promise<void>; cerrarSesion(): Promise<void>
```

- [ ] **Step 1: Escribir las pruebas**:
  - `verificarClave` acepta la correcta y rechaza otra; dos hashes de la misma clave difieren.
  - Una sesión vale a los 59 días y no a los 61.
  - Un token alterado no vale. Una sesión deja de valer al cambiar `CLAVE_HASH`.
  - Tras 5 fallos en 15 minutos `puedeIntentar` es `false`; a los 16 minutos, `true`; otro origen no se ve afectado.
- [ ] **Step 2: Verificar que fallan** con `npm test -- pruebas/sesion`.
- [ ] **Step 3: Implementar**: scrypt de `node:crypto`; JWT HS256 con jose, cuya llave deriva de `SECRETO_SESION` y `CLAVE_HASH`; cookie `httpOnly`, `secure` en producción, `sameSite: 'lax'`, ruta `/`. El origen se guarda como HMAC de la dirección IP.
- [ ] **Step 4: Implementar `npm run clave`**: pide la clave dos veces sin mostrarla, exige 10 caracteres o más y la carga en Vercel por entrada estándar (`vercel env add CLAVE_HASH production --force`). Con `--local` la escribe en `.env.local`. Nunca imprime la clave.
- [ ] **Step 5: Verificar** que pasan.
- [ ] **Step 6: Commit** `Agrega el ingreso con clave única`

### Task 5: Carga inicial

**Files:**
- Create: `scripts/cargar.ts`, `scripts/planilla.ts`, `src/carga/cargar.ts`, `datos/obras.json` (tres obras de ejemplo, reemplazadas en la Tarea 10)
- Test: `pruebas/carga/cargar.test.ts`

**Interfaces:**
- Consumes: `crearObra`, `agregarFoto`, `subirFoto`, `crearCategoria`, tabla `cargas`.
- Produces: `cargarObras(db, almacen, fichas: Ficha[], carpeta: string): Promise<{ agregadas: string[]; omitidas: string[] }>`
```ts
interface Ficha { slug: string; titulo: string; categoria: string; descripcion: string | null; medidas: string | null; destacada: boolean; fotos: string[] }
```

- [ ] **Step 1: Escribir las pruebas**: `cargar dos veces no duplica`; `no repone una obra eliminada`; `no modifica una obra editada`; `todas quedan por_encargo, sin precio y visibles`; `una foto faltante aborta antes de escribir y la nombra`.
- [ ] **Step 2: Verificar que fallan**, implementar y **verificar** que pasan.
- [ ] **Step 3: Implementar `npm run planilla`**: genera `fotos-originales/planilla.html`, con cada obra, sus fotos en orden, categoría y textos, y al final las fotos descartadas con su motivo (`datos` leídos de `fotos-originales/descartadas.json`, `{ archivo: string; motivo: string }[]`).
- [ ] **Step 4: Commit** `Agrega la carga inicial repetible`

### Task 6: Identidad e inicio

**Files:**
- Create: `src/app/globals.css`, `src/app/(sitio)/layout.tsx`, `src/componentes/{Encabezado,Pie,Guarda,Corazon,TarjetaObra,BotonConsulta,FotoObra}.tsx` con su CSS Module
- Create: `public/sitio/{paloma,ceci,encargos}-{960,1800}.webp`
- Modify: `src/app/(sitio)/page.tsx`, `src/app/layout.tsx`

**Interfaces:**
- Consumes: `obrasDestacadas`, `categoriasConObras`, reglas de la Tarea 1.
- Produces: `<TarjetaObra obra />`, `<FotoObra foto obra tamanos prioridad? />` (`<img>` con `srcset` de los tres tamaños, `width` y `height`), `<BotonConsulta obra? encargo? />`, `urlSitio(): string` en `src/sitio.ts`.

- [ ] **Step 1: Leer** el boceto `.superpowers/bocetos/laja-color.html` (paleta A) y `reference/craft-floor.md` de Impeccable.
- [ ] **Step 2: Implementar** las variables de color y tipografía, los componentes y el inicio en el orden del spec. La guarda es SVG con teselas fijas, decorativa para lectores de pantalla. Las tres fotos del sitio salen de las imágenes del boceto, sin metadatos.
- [ ] **Step 3: Animar la primera guarda** una sola vez al cargar, omitida con `prefers-reduced-motion`.
- [ ] **Step 4: Verificar en navegador** a 375, 768 y 1440 px: sin desborde horizontal, el texto no pisa la paloma, foco visible con teclado, y el inicio sin obras muestra la invitación a escribir.
- [ ] **Step 5: Commit** `Agrega la identidad visual y el inicio`

### Task 7: Obras y ficha

**Files:**
- Create: `src/app/(sitio)/obras/page.tsx`, `src/app/(sitio)/obras/[slug]/page.tsx`, `src/componentes/GaleriaObra.tsx`, `src/app/not-found.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/opengraph-image.tsx`, `src/componentes/Analitica.tsx`

**Interfaces:**
- Consumes: `obrasVisibles`, `obraPorSlug`, `obrasParecidas`, componentes de la Tarea 6.

- [ ] **Step 1: Implementar `/obras`** con filtros como enlaces y `aria-current`. Una categoría inexistente o vacía muestra "Todavía no hay obras acá" y un enlace a todas.
- [ ] **Step 2: Implementar la ficha** con galería usable con teclado y gesto. `generateMetadata` usa título, descripción y la foto principal de 960 px con URL absoluta. Oculta o inexistente: `notFound()`.
- [ ] **Step 3: Implementar** mapa del sitio y robots: sin `INDEXAR=si` todo el sitio es `noindex`; `/panel` lo es siempre. Analytics descarta las rutas `/panel` con `beforeSend`.
- [ ] **Step 4: Verificar** con `npm run build && npm start`: filtrar, abrir ficha, consultar, 404 de obra oculta y etiquetas `og:` en el HTML.
- [ ] **Step 5: Commit** `Agrega el catálogo y la ficha de cada obra`

### Task 8: Panel, ingreso y lista

**Files:**
- Create: `src/app/panel/layout.tsx`, `src/app/panel/ingresar/page.tsx`, `src/app/panel/(privado)/layout.tsx`, `src/app/panel/(privado)/page.tsx`, `src/app/panel/acciones.ts`, `src/app/panel/componentes/{FilaObra,DialogoPrecio,Buscador}.tsx`
- Test: `pruebas/panel/acciones.test.ts`

**Interfaces:**
- Consumes: Tareas 2 y 4.
- Produces:
```ts
type Resultado = { ok: true } | { ok: false; motivo: 'sesion' | 'datos' | 'error'; mensaje: string }
ingresar(clave: string): Promise<Resultado>; salir(): Promise<void>
guardarPrecio(id: string, texto: string): Promise<Resultado>; guardarEstado(id: string, estado: Estado): Promise<Resultado>
guardarVisible(id: string, visible: boolean): Promise<Resultado>; venderUnaObra(id: string): Promise<Resultado>
borrarObra(id: string): Promise<Resultado>
```

- [ ] **Step 1: Escribir las pruebas**: sin sesión, cada acción devuelve `motivo: 'sesion'` y la base queda igual; `guardarPrecio(id, '45.000')` guarda 45000; un precio inválido devuelve `motivo: 'datos'`; la sexta clave errónea devuelve "Demasiados intentos. Probá de nuevo en 15 minutos."
- [ ] **Step 2: Verificar que fallan**, implementar y **verificar** que pasan. Cada acción llama a `exigirSesion()` antes de leer datos y a `updateTag(ETIQUETA_OBRAS)` al terminar.
- [ ] **Step 3: Implementar las pantallas**: fondo claro, controles de 44 px o más, buscador por nombre, filtro por estado, botón fijo "Agregar obra". "Se vendió una" aparece sólo en obras disponibles. Eliminar abre un diálogo con "Ocultar" como alternativa.
- [ ] **Step 4: Verificar en navegador** a 375 px el ingreso, cada acción rápida y su reflejo en el sitio público.
- [ ] **Step 5: Commit** `Agrega el ingreso y la lista del panel`

### Task 9: Panel, editor

**Files:**
- Create: `src/app/panel/(privado)/obras/nueva/page.tsx`, `src/app/panel/(privado)/obras/[id]/page.tsx`, `src/app/panel/componentes/{EditorObra,CargadorFotos}.tsx`, `src/app/panel/fotos/route.ts`, `src/app/panel/achicar.ts`
- Modify: `src/app/panel/acciones.ts`
- Test: `pruebas/panel/editor.test.ts`

**Interfaces:**
- Consumes: Tareas 2, 3 y 8.
- Produces: `guardarObra(id: string | null, formulario: FormularioObra): Promise<Resultado & { id?: string; campos?: Record<string, string> }>`; `POST /panel/fotos` recibe `multipart` con `foto` y responde `Foto`, 401, 413 o 422; `achicar(archivo: File): Promise<Blob>` (lado mayor 2000 px, JPEG 0,85).

- [ ] **Step 1: Escribir las pruebas**: sin título, categoría o foto se devuelven esos `campos`; con 11 fotos, "Podés subir hasta 10 fotos por obra."; `POST` sin sesión responde 401 y no guarda nada; categoría nueva se crea y se asigna; editar sin una foto la borra del almacén.
- [ ] **Step 2: Verificar que fallan**, implementar y **verificar** que pasan. Cada subida limpia las fotos sueltas de más de 24 horas.
- [ ] **Step 3: Implementar el editor**: selección múltiple y cámara, avance por foto, reintento individual, reordenar con botones además del arrastre, principal marcada. Salir con cambios sin guardar pide confirmación.
- [ ] **Step 4: Sesión vencida**: borrar la cookie con el editor abierto y guardar. Esperado: los datos siguen en pantalla, con el aviso "Tu sesión venció. Entrá de nuevo en otra pestaña y volvé a guardar." y un enlace al ingreso.
- [ ] **Step 5: Verificar en navegador** a 375 px el alta con tres fotos, reordenar, editar y eliminar.
- [ ] **Step 6: Commit** `Agrega el editor de obras con fotos`

### Task 9b: Panel, categorías

**Files:**
- Create: `src/app/panel/(privado)/categorias/page.tsx` y sus componentes en `src/app/panel/componentes/`
- Modify: `src/db/obras.ts`, `src/app/panel/acciones.ts`, la navegación del panel
- Test: `pruebas/db/categorias.test.ts`, `pruebas/panel/categorias.test.ts`

**Interfaces:**
- Consumes: Tareas 2, 8 y 9.
- Produces: `renombrarCategoria(db, id, nombre): Promise<Categoria>`, `eliminarCategoria(db, id): Promise<void>`, `contarObrasPorCategoria(db): Promise<Record<string, number>>`; acciones `agregarCategoria(nombre)`, `guardarNombreCategoria(id, nombre)`, `borrarCategoria(id)`, todas `Promise<Resultado>`.

- [ ] **Step 1: Escribir las pruebas**: sin sesión, `motivo: 'sesion'` y la base queda igual; renombrar cambia nombre y slug y conserva las obras; un nombre vacío o igual a otro (sin distinguir mayúsculas ni tildes) devuelve `motivo: 'datos'`; corregir sólo tildes o mayúsculas de la misma categoría funciona; borrar una categoría con obras, aunque estén ocultas, devuelve `motivo: 'datos'` y no borra nada; borrar una vacía la quita.
- [ ] **Step 2: Verificar que fallan**, implementar y **verificar** que pasan. Cada acción termina con `updateTag(ETIQUETA_OBRAS)`.
- [ ] **Step 3: Implementar la pantalla** con el mismo lenguaje visual del panel y enlazarla desde la lista.
- [ ] **Step 4: Verificar en navegador** a 375 px: agregar, renombrar y ver el cambio en los filtros del sitio, intentar borrar una con obras y borrar una vacía.
- [ ] **Step 5: Commit** `Agrega la pantalla de categorías del panel`

### Task 10: Selección de fotos y fichas

**Files:**
- Modify: `datos/obras.json`
- Create (local, fuera del repo): `fotos-originales/`, `fotos-originales/descartadas.json`, `fotos-originales/planilla.html`

- [ ] **Step 1: Descargar** las fotos del Drive a `fotos-originales/`, con el identificador de Drive en el nombre del archivo.
- [ ] **Step 2: Agrupar** por obra con hash perceptual y revisión visual. Elegir de 1 a 4 por obra según nitidez, luz y encuadre. Cada descarte lleva su motivo.
- [ ] **Step 3: Completar las fichas** según "Carga inicial" del spec, con los nombres y medidas publicados en Instagram. Marcar 9 destacadas de categorías variadas.
- [ ] **Step 4: Verificar**: cada foto del Drive está en una ficha o en descartadas; `npm run planilla` y la carga local terminan sin errores.
- [ ] **Step 5: Aprobación de Julián** sobre la planilla. Aplicar sus correcciones.
- [ ] **Step 6: Commit** `Agrega las fichas de las obras iniciales`

### Task 11: Publicación

- [ ] **Step 1: Crear el proyecto** `cs-mosaico` en Vercel, conectarlo al repo y activar Web Analytics.
- [ ] **Step 2: Crear dos almacenes Blob públicos** (`csmosaico-fotos` para producción, `csmosaico-fotos-prueba` para lo demás) y la base Neon con una rama para pruebas. Julián acepta los términos de Neon.
- [ ] **Step 3: Cargar las variables** por entorno: `SECRETO_SESION` aleatorio y distinto en cada uno, y `URL_SITIO`. Julián corre `npm run clave`. `INDEXAR` queda sin definir.
- [ ] **Step 4: Aplicar migraciones**, publicar en producción y cargar las obras.
- [ ] **Step 5: Verificar en la dirección publicada** el recorrido completo del spec con una obra de prueba, eliminada al terminar; `noindex` presente; visita registrada en Analytics.

### Task 12: Revisión final

- [ ] **Step 1: Correr** `impeccable detect --json --changed` y Lighthouse móvil en inicio, obras y ficha. Esperado: accesibilidad 95 o más y rendimiento 90 o más.
- [ ] **Step 2: Revisión independiente** de toda la rama: spec, seguridad del panel y diseño en 375 y 1440 px.
- [ ] **Step 3: Corregir** lo encontrado y repetir las verificaciones afectadas.
- [ ] **Step 4: Documentar** en `README.md` cómo correrlo, publicar, cambiar la clave y cargar el número. Generar `DESIGN.md` con `impeccable document`.
- [ ] **Step 5: Entregar** a Julián el enlace y una guía breve del panel para Ceci. Con la aprobación de ambos y el número cargado, definir `INDEXAR=si` y volver a publicar.
