# csmosaico: categorías, tiempo de encargo y ambiente

Complementa `2026-12-13-catalogo-csmosaico-design.md`. Donde difieren, vale este documento.

## Intención

Que quien visita sepa de qué se trata cada categoría, qué tamaño tiene una pieza, cuánto tarda un
encargo y si sirve para exterior o interior. Ceci mantiene todo eso desde el panel.

## Fuera de alcance y anti-objetivos

- No se inventan datos: una descripción, medida, tiempo o ambiente sin confirmar queda vacío.
- No se borran obras ni fotos.
- No hay cálculo de fechas de entrega ni reservas.

## Categorías

| Orden pedido | Nombre | Slug | Descripción | Medida | Tiempo de encargo |
|---|---|---|---|---|---|
| 1 | Guardianes | `guardianes` | Cuneros para nacimiento o bautismo. | 12 × 15 cm | 3 días |
| 2 | Símbolos de fe | `simbolos-de-fe` | vacía | vacía | 3 días |
| 3 | Lajas | `lajas` | vacía | vacía | 5 días |
| 4 | Tutores | `tutores` | vacía | vacía | 3 días |
| 5 | Vírgenes | `virgenes` | vacía | vacía | desde 10 días |
| 6 | Cuadros y murales | `cuadros-y-murales` | vacía | vacía | vacío |

El orden en que se listan es el de alta de cada categoría; el panel no lo edita.

### Reubicación de las obras

| Obras de | Van a |
|---|---|
| Cruces | Símbolos de fe (es la misma categoría, renombrada) |
| Nacimientos (pesebres) | Símbolos de fe |
| `espiritu-santo-con-marco-marron`, `espiritu-santo-con-marco-blanco` | Símbolos de fe |
| Jardín, salvo el portamangueras | Tutores (es la misma categoría, renombrada) |
| `placa-colegio-del-huerto` | Vírgenes |
| `portamangueras`, `dos-fanales` | Cuadros y murales |
| Cuadros | Cuadros y murales (es la misma categoría, renombrada) |
| Corazones, Trabajos a pedido | Cuadros y murales |

`dos-fanales` queda oculta. Se eliminan las categorías Fanales, Nacimientos, Corazones y
Trabajos a pedido. Cualquier otra obra que esté en una categoría eliminada pasa a Cuadros y
murales, así que ninguna se pierde. La sección de encargos de la portada no cambia.

## Datos

- **Categoría** suma `descripcion`, `medidas` y `tiempo_encargo`: texto libre, opcionales.
- **Obra** suma `tiempo_encargo` (texto, opcional) y `ambiente` (`exterior`, `interior`, `ambos` o
  sin definir).
- La medida y el tiempo que se muestran son los de la obra; si están vacíos, los de su categoría.

## Sitio público

- `/obras?categoria=` muestra la descripción de la categoría elegida.
- `/obras?ambiente=exterior|interior` filtra y se combina con `categoria`. Las obras `ambos`
  aparecen en los dos; las sin definir, sólo sin filtro. Es un enlace, como el de categoría.
- Una combinación sin obras muestra un mensaje con enlace a todas.
- La ficha muestra medidas, "Tiempo de encargo" y "Para exterior", "Para interior" o "Para
  exterior o interior". Cada dato vacío se omite.

## Panel

- **Categorías:** además del nombre, editar descripción, medida y tiempo de encargo.
- **Editor de obra:** campos "Tiempo de encargo" y "Ambiente". En medidas y tiempo, el campo vacío
  indica qué valor hereda de la categoría.
- **Archivar** es la acción "Ocultar" existente, con su filtro "Ocultas".

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Migración de datos en `drizzle/` (elegido)** | Repetible en cada base; queda versionada | Actúa sobre slugs conocidos |
| Script aparte | Permite ensayar antes de escribir | Un paso manual más por entorno |
| Recategorizar a mano en el panel | Sin código | Unas 40 obras, una por una |

La migración parte de las categorías por slug y es correcta aunque Ceci haya editado obras. Marca
`ambiente` sólo en las obras cuya descripción de la carga inicial lo dice.

`datos/obras.json` refleja las categorías y el ambiente nuevos, para que una carga desde cero dé
el mismo catálogo.

## Calidad y publicación

- Pruebas: herencia de medida y tiempo, filtro combinado, edición de categorías y migración sobre
  una base con las categorías anteriores.
- El trabajo va en una rama. Migrar producción y publicar en `main` necesitan el visto bueno de
  Julián.

## Queda a criterio de quien construye

Disposición de los filtros y de los campos nuevos, textos de ayuda y límites de largo.
