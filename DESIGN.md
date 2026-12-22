---
name: Ceci Schaller
description: Teselas cortadas a mano, a plena luz.
colors:
  pastina: "#f6fafa"
  cielo: "#bfe7ed"
  cielo-claro: "#dcf2f5"
  blanco: "#ffffff"
  pizarra: "#2b3336"
  pizarra-media: "#46555b"
  cobalto: "#1c4fc6"
  celeste: "#8fd6e0"
  turquesa: "#35bcc8"
  hoja: "#93cf8f"
  rosa: "#f5a9ba"
  coral: "#f78a6c"
  ambar: "#fbab34"
  ambar-claro: "#ffbf5c"
  sol: "#ffcd57"
typography:
  display:
    fontFamily: "Grenze, Georgia, serif"
    fontSize: "clamp(3rem, 5.7vw, 5.5rem)"
    fontWeight: 300
    lineHeight: 0.92
  headline:
    fontFamily: "Grenze, Georgia, serif"
    fontSize: "clamp(2.5rem, 4.6vw, 4.25rem)"
    fontWeight: 300
    lineHeight: 1
  title:
    fontFamily: "Grenze, Georgia, serif"
    fontSize: "1.3125rem"
    fontWeight: 400
    lineHeight: 1.12
  body:
    fontFamily: "Rosario, system-ui, sans-serif"
    fontSize: "1.125rem"
  label:
    fontFamily: "Rosario, system-ui, sans-serif"
    fontSize: "1rem"
components:
  boton-consulta:
    backgroundColor: "{colors.ambar}"
    textColor: "{colors.pizarra}"
    padding: "12px 28px 12px 22px"
    height: "56px"
  boton-consulta-hover:
    backgroundColor: "{colors.ambar-claro}"
  boton-cobalto:
    backgroundColor: "{colors.cobalto}"
    textColor: "{colors.blanco}"
  filtro:
    backgroundColor: "{colors.cielo-claro}"
    textColor: "{colors.pizarra}"
    padding: "10px 15px 11px"
  filtro-elegido:
    backgroundColor: "el vidrio de la categoría"
    textColor: "{colors.pizarra}"
---

# Design System: Ceci Schaller

Describe el sitio público. El panel (`/panel`) usa la misma tipografía y el mismo cobalto, con
controles de forma convencional: es una herramienta de trabajo.

## Overview

**Creative North Star: "Teselas a plena luz"**

La página se arma como una obra de Ceci: piezas cortadas a mano, con la junta a la vista, miradas
de día. El fondo es la pastina clara que llena las juntas; encima van el cielo de la paloma, el azul
del logo y los vidrios de colores de las obras. Las teselas son la estructura, no un adorno: fotos,
botones, filtros, rótulos y campos de color son cuadriláteros apenas irregulares que encajan entre sí.

**Key Characteristics:**

- Fondo claro con el grano de la pastina, en todas las páginas.
- Cada página abre y cierra con un campo de cielo, cortado en diagonal.
- Cada categoría tiene su vidrio, el mismo en el inicio, los filtros y las fichas.
- Bordes de cuatro vértices, nunca redondeados.
- Fotos enteras y grandes, en filas que llenan el ancho.

## Colors

Luz de día, azules de vidrio y colores de las obras en dosis de tesela.

### Superficies

- **Pastina** (#f6fafa): fondo del sitio, bajo la textura `public/sitio/pastina.webp`.
- **Cielo** (#bfe7ed): encabezado, portadas y pie. **Cielo claro** (#dcf2f5): filtros en reposo.

### Tinta

- **Pizarra** (#2b3336): texto, también sobre los vidrios. **Pizarra media** (#46555b): datos
  secundarios.
- **Cobalto** (#1c4fc6): títulos, enlaces, anillo de foco, la marca de la sección actual y el campo
  "Soy Ceci". Es el azul del logo.

### Amarillos

- **Ámbar** (#fbab34): el botón para escribirle a Ceci y la marca de "Disponible". **Sol** (#ffcd57):
  los campos y las piezas que invitan a encargar.

### Vidrios

- **Celeste, cobalto, turquesa, hoja, rosa y coral**: uno por categoría, en ese orden
  (`src/componentes/vidrios.ts`). También arman la guarda y la rueda de la portada.

### Named Rules

**The Amarillo Rule.** El amarillo señala dónde se conversa con Ceci. Una acción que lleva a otra
página del sitio va en cobalto; sobre un campo amarillo, el botón de consulta también.

**The Vidrio Rule.** El color de una categoría acompaña siempre a su nombre: nunca lo reemplaza.

**The Pizarra Rule.** Sobre todos los colores claros el texto va en pizarra; el blanco es sólo para
cobalto. Todos los pares cumplen AA (4,5:1) en texto corrido.

## Typography

**Display Font:** Grenze (Georgia). **Body Font:** Rosario (system-ui).

Grenze tiene quiebres de letra gótica que se leen como cortes de pinza; Rosario la acompaña sin
competir.

### Hierarchy

- **Display** (300, hasta 5.5rem, 0.92): el titular del inicio, en dos líneas.
- **Headline** (300, hasta 4.25rem, 1): títulos de sección. Los campos de color llegan a 5.75rem.
- **Title** (400, 1.3125rem): nombre de cada obra en la grilla.
- **Body** (400, 1.125rem): texto, en líneas de hasta 36 caracteres en los campos y 38rem en el catálogo.
- **Label** (400, 1rem): datos, estados y cuentas. Es el tamaño mínimo de lectura.

## Layout

- Contenido de hasta 90rem, con margen lateral de 1.25rem a 2.5rem.
- Quiebres en 48em, 64em y 80em; la portada pasa a dos columnas en 55em.
- **Filas justificadas** (`GrillaObras`): las fotos de una fila comparten alto y cada una ocupa un
  ancho proporcional a su forma. Entran unas 2, 3, 4 o 5 fotos de 3:4 por fila; `filas.ts` ajusta
  ese número para que ninguna obra quede suelta en la última ni mucho más grande que las demás.
- **Mosaico de categorías** (`MosaicoCategorias`): los cortes salen de `src/componentes/mosaico.ts`.
- **Campos** (`#ceci`, `#encargos`, `Invitacion`): bordes en diagonal con desnivel `--sesgo` y una
  junta de pastina de 0.5rem a 0.75rem entre foto y texto.

## Elevation & Depth

Sin sombras ni degradados de volumen. La profundidad sale de la junta: la pastina que asoma
entre dos piezas.

## Shapes

Los cortes son `clip-path` de cuatro vértices en el mismo orden, para poder animar de uno a otro:
`--corte-foto-1` a `-5` en porcentajes, `--corte-boton` y `--corte-rotulo` en píxeles. El corte va en
una capa propia (`::before`) cuando el elemento recibe foco, para que el anillo se vea entero.

## Components

### Botón de consulta

Tesela con el logo del canal que abre (WhatsApp o Instagram). Al pasar el puntero cambia de corte,
como si se acomodara; al apretar se achica 2px. Alto mínimo de 56px.

### Filtros

Teselas con una muestra del vidrio de la categoría y la cantidad de obras. Con todas las obras a la
vista empiezan desplegadas; al pasarlas quedan en una fila fija arriba hasta el final del catálogo.
La elegida se llena de su vidrio; recorriendo todas las obras, la sección que se mira lleva un
subrayado. En el celular la fila se desliza y se desvanece hacia donde sigue, con "Todas" siempre a
la vista al comienzo.

### Tarjeta de obra

Foto y nombre. El precio aparece si está cargado, y el estado sólo si la obra está disponible o
vendida: el catálogo dice una vez que el resto se hace por encargo. Al acercarse, la foto muestra sus
esquinas completas; al abrirla, crece hasta su lugar en la ficha.

### Pieza de cierre

Tesela de color que completa la última fila de una grilla (`PiezaCierre`). En el catálogo entero es
amarilla e invita a pedir algo distinto, con una pregunta por sección y el canal que abre; con una
categoría elegida toma el vidrio de la que sigue.

### Espera

El filtro o la obra que se toca responde en el momento: el filtro toma su color y una línea avanza
hasta que llega la página (`MarcaDeCarga`).

### Ficha

El título y el estado entran en la primera pantalla del celular, por encima del botón fijo. Los datos
que no están cargados se nombran en una frase que invita a preguntarlos. Las miniaturas van al lado
de una foto vertical y debajo de una apaisada, para que la obra ocupe todo el lugar que hay. La
galería mide lo que la foto más alta: nada se corre al pasar de una a otra.

### Estado

Una tesela antes del texto: ámbar llena si está disponible, a medio llenar si es por encargo, partida
si se vendió. El texto siempre acompaña a la marca.

### Portada

La paloma empieza cubierta por una rueda de teselas de color que se retiran del centro hacia afuera
en 1,5 segundos, una vez por visita. Con movimiento reducido la foto está a la vista desde el principio.

### Guarda

Franja de teselas generada por `scripts/guarda.ts`. Separa la portada y cierra cada página.

## Do's and Don'ts

### Do:

- **Do** usar los cortes de `globals.css`; una pieza nueva reutiliza uno de ellos.
- **Do** mostrar las fotos enteras en la ficha y permitir acercarlas.
- **Do** definir los estilos base de un componente que recibe `className` con `:where()`.
- **Do** animar con `--curva` y dejar una versión quieta para `prefers-reduced-motion`.

### Don't:

- **Don't** redondear esquinas ni agregar sombras en el sitio público.
- **Don't** usar cobalto en texto corrido que no se puede tocar: es para títulos y enlaces.
- **Don't** usar amarillo para una acción que no sea escribirle a Ceci.
- **Don't** escribir texto con un vidrio sobre fondo claro: los vidrios son fondos.
- **Don't** bajar de 1rem el texto que se lee, ni de 44px lo que se toca.
