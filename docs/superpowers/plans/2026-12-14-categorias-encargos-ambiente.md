# Categorías, tiempo de encargo y ambiente: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Categorías nuevas con descripción, medida y tiempo de encargo heredables, y filtro exterior/interior.

**Architecture:** Dos migraciones en `drizzle/` (columnas y datos). La herencia obra → categoría es una regla pura de `src/dominio/obra.ts` que usan el sitio y el panel.

**Tech Stack:** Next.js 16, React 19, Drizzle ORM, PGlite en pruebas, Vitest, zod.

**Spec:** `docs/superpowers/specs/2026-12-14-categorias-encargos-ambiente-design.md`

## Global Constraints

- No se inventan datos: lo sin confirmar queda `null` y no se muestra.
- No se borran obras ni fotos.
- Textos en español rioplatense.
- Comentarios que documentan el código tal como está, sin historia ni alternativas descartadas.
- Límites: descripción de categoría 300, medidas 80, tiempo de encargo 40.
- Rama `feedback-ceci-1`. Sin push, sin `db:migrar` ni `cargar` contra bases remotas.
- El repo es público: ninguna credencial ni número de WhatsApp.

## Review Focus

1. Guardar una obra con medidas y tiempo vacíos: quedan `null` y siguen heredando (Task 4).
2. Campo con sólo espacios en obra o categoría: se guarda `null` (Task 4).
3. `?ambiente=cualquiercosa` o repetido: se ignora o vale el primero, sin error (Task 3).
4. Migración sobre una base donde Ceci ya movió una obra o creó una categoría con un slug nuevo (Task 1).
5. Editar una categoría sin cambiarle el nombre: no da "ya existe" (Task 2).

---

### Task 1: Esquema, migración de datos y carga inicial

**Files:**
- Modify: `src/db/esquema.ts`, `datos/obras.json`, `src/carga/cargar.ts`
- Create: `drizzle/0002_*.sql` (generada), `drizzle/0003_categorias_ceci.sql`
- Test: `pruebas/db/migracion-categorias.test.ts`; ajustar `pruebas/db/categorias.test.ts`, `pruebas/db/obras.test.ts`, `pruebas/panel/categorias.test.ts`

**Interfaces:**
- Produces: `categorias.descripcion | medidas | tiempoEncargo` (columna `tiempo_encargo`), `obras.tiempoEncargo`, `obras.ambiente` (`text`, enum `'exterior' | 'interior' | 'ambos'`), todas anulables.
- Produces: slugs `guardianes`, `simbolos-de-fe`, `lajas`, `tutores`, `virgenes`, `cuadros-y-murales`.

- [ ] **Step 1: Agregar las columnas al esquema** y generar: `npm run db:generar`, luego `npx drizzle-kit generate --custom --name=categorias_ceci`. Esperado: `0002_*.sql` con cinco `ADD COLUMN` y `0003_categorias_ceci.sql` vacío.

- [ ] **Step 2: Escribir la prueba que falla.** La preparación borra todas las categorías de la base de prueba, inserta las diez de `0001` y ejecuta las sentencias de `0003` separadas por `--> statement-breakpoint`.
  - `deja las seis categorías en orden`: `listarCategorias` da los slugs `['guardianes','simbolos-de-fe','lajas','tutores','virgenes','cuadros-y-murales']`.
  - `carga los valores`: guardianes con descripción `Cuneros para nacimiento o bautismo.`, medidas `12 × 15 cm`, tiempo `3 días`; `simbolos-de-fe` y `tutores` `3 días`; `lajas` `5 días`; `virgenes` `desde 10 días`; `cuadros-y-murales` todo `null`.
  - `reubica las obras`: una obra por cada fila de la tabla "Reubicación" del spec termina en su categoría; `dos-fanales` queda `visible: false` con sus fotos.
  - `respeta lo que ya se movió`: `portamangueras` puesta en `lajas` sigue en `lajas`.
  - `tolera un slug nuevo ya creado`: con una categoría `tutores` preexistente y obras en `jardin`, la migración corre y esas obras quedan en `tutores`.
  - `marca el ambiente`: `exterior` para `koi-turquesa`, `koi-naranja`, `koi-blanco-y-negro`, `nuestra-senora-del-carmen`, `faro-de-esperanza`, `paternar`, `libelulas`, `lilium`; `ambos` para `hada-rosada`, `hada-celeste`; `null` para el resto.

  Las obras de prueba toman su slug del título (`obraDePrueba(db, { titulo: 'Dos fanales' })`).

- [ ] **Step 3: Correr** `npx vitest run pruebas/db/migracion-categorias.test.ts`. Esperado: FAIL.

- [ ] **Step 4: Escribir `0003`**, en este orden:
  1. `INSERT ... ON CONFLICT (slug) DO NOTHING` de las seis categorías.
  2. `UPDATE` de nombre, descripción, medidas y tiempo por slug.
  3. Mover obras por slug, sólo si siguen en su categoría original: los dos `espiritu-santo-con-marco-*` (de `cuadros`) a `simbolos-de-fe`; `placa-colegio-del-huerto` (de `trabajos-a-pedido`) a `virgenes`; `portamangueras` (de `jardin`) a `cuadros-y-murales`.
  4. `dos-fanales`: `visible = false`.
  5. Mover por categoría: `cruces`, `nacimientos` → `simbolos-de-fe`; `jardin` → `tutores`; `cuadros`, `corazones`, `trabajos-a-pedido`, `fanales` → `cuadros-y-murales`.
  6. `DELETE` de `cruces`, `jardin`, `cuadros`, `nacimientos`, `corazones`, `trabajos-a-pedido`, `fanales`.
  7. Un `UPDATE categorias SET orden = DEFAULT` por slug, en el orden de la prueba (Postgres admite ese update sobre una identidad `GENERATED ALWAYS`).
  8. `ambiente` por slug.

- [ ] **Step 5: Actualizar la carga.** En `fichaSchema` sumar `ambiente: z.enum(['exterior','interior','ambos']).optional()`. En `datos/obras.json`, aplicar a cada ficha la categoría y el ambiente nuevos, quitar la ficha `dos-fanales`. El paso de `ambiente` a `crearObra` se hace en Task 2.

- [ ] **Step 6: Ajustar las pruebas existentes** a las seis categorías (cantidades 6 y 7 donde dice 10 y 11; `cruces` → `simbolos-de-fe`, `jardin` → `tutores`). Correr `npm test`. Esperado: PASS.

- [ ] **Step 7: Commit** `Reorganiza las categorías y suma las columnas de encargo y ambiente`.

### Task 2: Reglas y consultas

**Files:**
- Modify: `src/dominio/obra.ts`, `src/db/obras.ts`, `src/db/publico.ts`, `src/carga/cargar.ts`, `src/app/panel/acciones.ts`, `pruebas/db/ayuda.ts`, `pruebas/seo.test.ts`
- Test: `pruebas/dominio/obra.test.ts`, `pruebas/db/categorias.test.ts`, `pruebas/db/publico.test.ts`

**Interfaces:**
- Produces, en `dominio/obra.ts`:
  - `type Ambiente = 'exterior' | 'interior' | 'ambos'`
  - `Categoria` suma `descripcion`, `medidas`, `tiempoEncargo`: `string | null`; `Obra` suma `tiempoEncargo: string | null`, `ambiente: Ambiente | null`
  - `medidasDe(o: Pick<Obra,'medidas'|'categoria'>): string | null`
  - `tiempoEncargoDe(o: Pick<Obra,'tiempoEncargo'|'categoria'>): string | null`
  - `textoAmbiente(a: Ambiente | null): string | null`: `Para exterior`, `Para interior`, `Para exterior o interior`
- Produces: `DatosObra` suma `tiempoEncargo`, `ambiente`.
- Produces: `editarCategoria(db: Db, id: string, d: { nombre: string; descripcion: string | null; medidas: string | null; tiempoEncargo: string | null }): Promise<Categoria>`, con los errores de `renombrarCategoria`, a la que reemplaza.
- Produces: `obrasVisiblesEn(db, categoria?: string, ambiente?: 'exterior' | 'interior')` y `obrasVisibles(categoria?, ambiente?)`.

- [ ] **Step 1: Pruebas que fallan.**
  - `medidasDe` y `tiempoEncargoDe`: el valor de la obra gana; con `null` da el de la categoría; sin ninguno, `null`.
  - `textoAmbiente`: los tres textos y `null`.
  - `editarCategoria guarda los detalles sin cambiar el nombre`: mismo slug, sin `CategoriaDuplicada`.
  - `el filtro de ambiente incluye las obras para ambos`: con obras `exterior`, `interior`, `ambos` y `null`, `'exterior'` da la primera y la tercera; sin filtro, las cuatro; combinado con categoría, sólo las de esa categoría.
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** `cargarObras` y `listarCategorias` devuelven los campos nuevos; `crearObra` y `editarObra` los guardan; `cargar.ts` pasa `ambiente` y `tiempoEncargo: null`. `acciones.ts` pasa a `editarCategoria` conservando los detalles actuales y `null` en los campos nuevos de la obra, hasta Task 4.
- [ ] **Step 4:** `npm test && npx tsc --noEmit`. Esperado: PASS.
- [ ] **Step 5: Commit** `Hereda medidas y tiempo de la categoría y filtra por ambiente`.

### Task 3: Sitio público

**Files:**
- Create: `src/app/(sitio)/obras/filtros.ts`
- Modify: `src/app/(sitio)/obras/page.tsx`, `obras.module.css`, `src/app/(sitio)/obras/[slug]/page.tsx`, `ficha.module.css`
- Test: `pruebas/filtros.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces: `leerAmbiente(valor: string | string[] | undefined): 'exterior' | 'interior' | undefined` y `rutaDeObras(categoria?: string, ambiente?: 'exterior' | 'interior'): string`.

- [ ] **Step 1: Pruebas que fallan.** `leerAmbiente('exterior') === 'exterior'`; `'ambos'`, `'x'`, `''`, `undefined` dan `undefined`; `['interior','exterior']` da `'interior'`. `rutaDeObras()` es `/obras`; `rutaDeObras('lajas','exterior')` es `/obras?categoria=lajas&ambiente=exterior`.
- [ ] **Step 2:** `npx vitest run pruebas/filtros.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Segunda barra de enlaces "Todos los ambientes / Exterior / Interior" (`aria-label="Ambiente"`); cada filtro conserva el otro. Con categoría elegida, mostrar su descripción bajo las barras. Sin resultados: "Todavía no hay obras acá." y "Ver todas las obras". La ficha usa `medidasDe`, "Tiempo de encargo" con `tiempoEncargoDe` y `textoAmbiente`; cada línea se omite si es `null`. La descripción de metadatos de `/obras` pasa a `Todos los mosaicos de Ceci Schaller: guardianes, lajas, vírgenes, tutores y más.`
- [ ] **Step 4:** `npm test && npx tsc --noEmit && npm run build`. Esperado: PASS.
- [ ] **Step 5: Commit** `Muestra descripción, encargo y ambiente en el sitio`.

### Task 4: Panel y documentación

**Files:**
- Modify: `src/app/panel/formulario.ts`, `acciones.ts`, `componentes/EditorObra.tsx`, `componentes/FilaCategoria.tsx`, `componentes/ListaCategorias.tsx`, `componentes/Categorias.module.css`, `(privado)/categorias/page.tsx`, `(privado)/obras/[id]/page.tsx`, `(privado)/obras/nueva/page.tsx`, `docs/guia-panel.md`, `PRODUCT.md`
- Test: `pruebas/panel/editor.test.ts`, `pruebas/panel/categorias.test.ts`

**Interfaces:**
- Consumes: `editarCategoria`, `DatosObra`, `Categoria`.
- Produces: `FormularioObra` suma `tiempoEncargo: string`, `ambiente: '' | Ambiente`; `LIMITES` suma `tiempoEncargo: 40`, `categoriaDescripcion: 300`; acción `guardarCategoria(id: string, datos: { nombre: string; descripcion: string; medidas: string; tiempoEncargo: string }): Promise<Resultado>`, a la que pasa `guardarNombreCategoria`.

- [ ] **Step 1: Pruebas que fallan.**
  - `guardarObra` con `medidas: '   '`, `tiempoEncargo: ''`, `ambiente: ''` guarda los tres `null`.
  - `guardarObra` con `tiempoEncargo: '7 días'`, `ambiente: 'ambos'` los guarda.
  - `guardarCategoria` guarda los tres detalles recortados; con espacios, `null`; con 301 letras de descripción devuelve error y no escribe; sin sesión no escribe.
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** El editor suma "Tiempo de encargo" y el selector "Ambiente" (`Sin definir`, `Exterior`, `Interior`, `Exterior o interior`). Bajo medidas y tiempo, si la categoría elegida tiene valor: "Si lo dejás vacío se usa el de la categoría: <valor>." La fila de categoría cambia "Cambiar nombre" por "Editar", con los cuatro campos en el mismo formulario y el foco como está hoy. `guia-panel.md` explica los campos nuevos y que "Ocultar" archiva; `PRODUCT.md` lista las categorías actuales.
- [ ] **Step 4:** `npm test && npm run lint && npx tsc --noEmit && npm run build`. Esperado: PASS.
- [ ] **Step 5: Recorrido en navegador** con base local (`npm run cargar`, `npm run dev`), en ancho de celular y escritorio: filtrar por categoría y ambiente, abrir un guardián (12 × 15 cm, 3 días), editar una categoría y una obra. Informar lo que no se pueda probar.
- [ ] **Step 6: Commit** `Edita categorías, tiempo y ambiente desde el panel`.
