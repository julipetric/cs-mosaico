---
name: Ceci Schaller
description: Teselas cortadas a mano sobre laja.
colors:
  pizarra: "#2b3336"
  pizarra-clara: "#3a4549"
  pizarra-hover: "#1d2325"
  tinta: "#eef2f2"
  blanco: "#ffffff"
  cobalto: "#1b4db3"
  turquesa: "#2a9fb0"
  celeste: "#8fd6e0"
  petroleo: "#0d6f78"
  ambar: "#f3a53c"
  ambar-hover: "#fbc472"
  terracota: "#e0623a"
  sobre-ambar: "#241703"
  sobre-turquesa: "#0e2226"
typography:
  display:
    fontFamily: "Grenze, Georgia, serif"
    fontSize: "clamp(3rem, 5.7vw, 5.5rem)"
    fontWeight: 400
    lineHeight: 0.92
  headline:
    fontFamily: "Grenze, Georgia, serif"
    fontSize: "clamp(2.5rem, 4.6vw, 4.25rem)"
    fontWeight: 400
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
    textColor: "{colors.sobre-ambar}"
    padding: "12px 28px 12px 22px"
    height: "56px"
  boton-consulta-hover:
    backgroundColor: "{colors.ambar-hover}"
  boton-pizarra:
    backgroundColor: "{colors.pizarra}"
    textColor: "{colors.blanco}"
  filtro:
    backgroundColor: "{colors.pizarra-clara}"
    textColor: "{colors.celeste}"
    padding: "9px 15px 10px"
  filtro-activo:
    backgroundColor: "{colors.celeste}"
    textColor: "{colors.sobre-turquesa}"
---

# Design System: Ceci Schaller

Describe el sitio público. El panel (`/panel`) usa la misma tipografía y los mismos colores sobre
fondo claro, con controles de forma convencional: es una herramienta de trabajo.

## Overview

**Creative North Star: "Teselas sobre laja"**

La página se arma como una obra de Ceci: piezas cortadas a mano, apoyadas sobre pizarra, con la
junta a la vista. Las teselas son la estructura, no un adorno: fotos, botones, filtros, rótulos y
campos de color son cuadriláteros apenas irregulares que encajan entre sí.

El color fuerte lo ponen las obras. La interfaz aporta pizarra, azules y un solo acento cálido.

**Key Characteristics:**

- Fondo de laja con textura propia, en todas las páginas.
- Bordes de cuatro vértices, nunca redondeados.
- Fotos enteras y grandes, en filas que llenan el ancho.
- El color cálido es ámbar y señala lo que se puede hacer.

## Colors

Pizarra y azules de vidrio, con ámbar como única luz cálida.

### Primary

- **Pizarra** (#2b3336): fondo de todo el sitio, bajo la textura `public/sitio/laja.webp`.
- **Ámbar** (#f3a53c): botón de consulta, subrayado de la sección actual, marca de "Disponible" y
  anillo de foco.

### Secondary

- **Cobalto** (#1b4db3) y **Turquesa** (#2a9fb0): campos de color a todo el ancho y piezas de cierre.
- **Celeste** (#8fd6e0): enlaces de navegación secundaria, filtros e íconos. El texto corrido va en
  tinta: celeste siempre quiere decir que se puede tocar.

### Neutral

- **Tinta** (#eef2f2): texto. **Pizarra clara** (#3a4549): filtros en reposo y botón secundario.
- **Petróleo** (#0d6f78): fondo de una foto mientras carga y filtros al pasar el puntero.

### Named Rules

**The Una Luz Rule.** Hay una sola acción ámbar por pantalla: escribirle a Ceci. Sobre turquesa el
ámbar no se distingue y el botón pasa a pizarra.

**The Terracota Rule.** Terracota aparece sólo en la guarda.

## Typography

**Display Font:** Grenze (Georgia). **Body Font:** Rosario (system-ui).

Grenze tiene quiebres de letra gótica que se leen como cortes de pinza; Rosario la acompaña sin
competir.

### Hierarchy

- **Display** (400, hasta 5.5rem, 0.92): el titular del inicio, en dos líneas.
- **Headline** (400, hasta 4.25rem, 1): títulos de sección. Los campos de color llegan a 5.75rem.
- **Title** (400, 1.3125rem): nombre de cada obra en la grilla.
- **Body** (400, 1.125rem): texto, en líneas de hasta 36 caracteres en los campos y 38rem en el catálogo.
- **Label** (400, 1rem): datos, estados y cuentas. Es el tamaño mínimo de lectura.

## Layout

- Contenido de hasta 90rem, con margen lateral de 1.25rem a 2.5rem.
- Quiebres en 48em, 64em y 80em; la portada pasa a dos columnas en 55em.
- **Filas justificadas** (`GrillaObras`): las fotos de una fila comparten alto y cada una ocupa un
  ancho proporcional a su forma. Entran 2, 3, 4 o 5 fotos de 3:4 por fila.
- **Mosaico de categorías** (`MosaicoCategorias`): los cortes salen de `src/componentes/mosaico.ts`.
- **Campos** (`#ceci`, `#encargos`, `Invitacion`): bordes en diagonal con desnivel `--sesgo` y una
  junta de pizarra de 0.5rem a 0.75rem entre foto y texto.

## Elevation & Depth

Sin sombras ni degradados de volumen. La profundidad sale de la junta: el fondo de laja que asoma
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

Teselas en una fila pegada arriba, con la cantidad de obras. La elegida es celeste con texto oscuro.
En el celular la fila se desliza y se desvanece del lado que sigue.

### Tarjeta de obra

Foto, nombre y estado. El precio aparece si está cargado. Al acercarse, la foto muestra sus esquinas
completas; al abrirla, crece hasta su lugar en la ficha.

### Estado

Una tesela antes del texto: ámbar llena si está disponible, contorno si es por encargo, partida si se
vendió. El texto siempre acompaña a la marca.

### Portada

La paloma empieza cubierta por una rueda de teselas de color que se retiran del centro hacia afuera
en 1,5 segundos. Con movimiento reducido la foto está a la vista desde el principio.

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
- **Don't** usar celeste para texto que no se puede tocar.
- **Don't** poner una segunda acción ámbar en la misma pantalla.
- **Don't** bajar de 1rem el texto que se lee, ni de 44px lo que se toca.
