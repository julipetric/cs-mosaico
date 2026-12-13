# csmosaico: diseño del catálogo

## Intención

Ceci Schaller hace mosaicos, de catálogo y a pedido. Necesita un lugar propio donde mostrar sus
obras y desde el cual quien se interesa le escriba por WhatsApp. Tiene que poder mantenerlo al
día sola, desde el celular.

`PRODUCT.md` contiene los hechos del producto. Este documento define qué se construye.

## Objetivos

- Que una persona encuentre una obra y le escriba a Ceci en pocos toques.
- Que Ceci cargue, edite, oculte o elimine obras sin ayuda técnica.
- Que la página refleje su identidad: pizarra, azules y color de mosaico.
- Costo cero en los planes gratuitos, con tráfico bajo.

## Fuera de alcance

- Carrito, pagos, cuentas de visitantes, formularios de contacto y reseñas.
- Talleres, ubicación y envíos.
- Más de un usuario en el panel, o recuperación de clave por mail.
- Edición desde el panel de los textos fijos de la portada.

## Lo que sería un fracaso

- Que Ceci necesite llamar a Julián para cambiar un precio.
- Que la página afirme datos no confirmados: precios, medidas o disponibilidad inventados.
- Que la interfaz compita con las fotos.

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Next.js + base de datos + panel propio (elegido)** | Cambios al instante; panel a medida del celular; una sola clave | Hay que construir el panel |
| Catálogo guardado en el repositorio | Lo más simple de alojar | Cada cambio exige republicar, y Ceci no puede hacerlo sola |
| Gestor de contenidos externo | Panel ya hecho | Otra cuenta, y una interfaz genérica que aprender |

## Páginas públicas

**Inicio `/`**, en este orden:

1. Portada: paloma circular en grande, "Mosaico, pieza por pieza", su frase y el botón
   "Escribime por WhatsApp".
2. Guarda de teselas.
3. "Soy Ceci": foto junto al mural de flores sobre campo cobalto. Es el destino de "Sobre mí".
4. Obras destacadas: las 9 más nuevas entre las marcadas como destacadas, con los enlaces a cada categoría y "Ver todas las obras".
5. "¿Tenés una idea? La hacemos mosaico": encargos, sobre campo turquesa, con botón de WhatsApp.
6. Pie con el logo, Instagram y WhatsApp.

**Obras `/obras`**: todas las obras visibles, con filtro `?categoria=`. El filtro es un enlace,
así que se puede compartir. Sólo aparecen categorías con obras visibles. Orden: destacadas,
luego disponibles y por encargo, luego vendidas; dentro de cada grupo, las más nuevas primero.

**Ficha `/obras/[slug]`**: fotos, título, categoría, descripción, medidas, estado, precio y
botón de consulta. Debajo, hasta 3 obras de la misma categoría. Al compartirla por WhatsApp
muestra la foto y el título. Una obra oculta o inexistente responde 404.

### Estados y precio

| Estado | Etiqueta | Precio | Botón |
|---|---|---|---|
| Disponible | "Disponible", o "N disponibles" si el stock es mayor que 1 | Precio o "Consultar precio" | "Consultar por esta obra" |
| Por encargo | "Por encargo" | Precio con "desde", o "Consultar precio" | "Encargar una así" |
| Vendida | "Vendida" | No se muestra | "Quiero algo parecido" |

Los precios son en pesos argentinos, enteros, con formato `$ 45.000`.

### Contacto

Los botones abren `wa.me` con un mensaje que nombra la obra e incluye su enlace. Ejemplo:
"Hola Ceci, quería consultarte por «Hogar»: https://…". El número vive en una variable de
entorno. Mientras no esté configurado, los botones llevan al mensaje directo de Instagram
(`@cecischaller.mosaico`). Cambiarlo requiere volver a publicar el sitio.

### Textos

Borradores en la voz de Ceci, sujetos a su aprobación. La frase de la portada es propia de ella.

- **Portada:** "Mosaico, pieza por pieza". "Piezas que capturan la esencia de tus emociones y la
  transforman en una obra atemporal."
- **Soy Ceci:** "Hago mosaicos a mano. Podés elegir una obra ya terminada o contarme una idea y
  la hacemos juntos."
- **Encargos:** "¿Tenés una idea? La hacemos mosaico". "Contame qué te gustaría, para qué lugar y
  de qué tamaño. Si tenés una foto o un dibujo, mandámelo también." Botón: "Contame tu idea por
  WhatsApp".

## Panel de Ceci `/panel`

- **Ingreso** con una única clave. La sesión dura 60 días en ese dispositivo, con opción de salir.
- **Lista** de obras con miniatura, estado y precio; buscador por nombre y filtro por estado.
- **Acciones rápidas** desde la lista: cambiar precio, cambiar estado, ocultar o mostrar, y
  "Se vendió una", que resta 1 al stock. Al llegar a 0 la obra pasa a Vendida.
- **Alta y edición**: fotos, título, categoría (existente o nueva), estado, precio, stock,
  medidas, descripción, destacada y visible. Para guardar sólo hacen falta título, categoría y
  una foto.
- **Fotos**: elegir varias de la galería o sacar con la cámara, reordenar, marcar la principal y
  quitar. Se ve el avance de cada subida.
- **Categorías**: lista con la cantidad de obras de cada una; agregar, cambiar el nombre y
  borrar. Sólo se borra una categoría sin obras, contando las ocultas; si tiene, el panel lo
  explica y ofrece verlas.
- **Eliminar** pide confirmación, avisa que es definitivo y ofrece "Ocultar". Borra también
  las fotos.
- Los cambios se ven en la página pública al guardar.
- Ante un error, el formulario conserva lo escrito y dice cómo seguir.

El panel usa fondo claro y controles grandes: se usa con el celular, muchas veces a plena luz.
No aparece en buscadores ni se enlaza desde la página pública.

## Datos

**Obra**: título, slug único, categoría, descripción, medidas (texto libre), precio opcional,
estado, stock, destacada, visible, fecha de alta.

El stock existe sólo en obras disponibles, y ahí es como mínimo 1. En los otros estados se guarda
vacío y el panel no lo muestra. Al volver a Disponible arranca en 1. El precio se conserva en
todos los estados, aunque una obra vendida no lo muestre. 
El slug nace del título y queda fijo, para que los enlaces compartidos
no se rompan.

**Foto**: obra, orden, ancho, alto, direcciones de cada tamaño y texto alternativo. La primera es
la principal. El texto alternativo por defecto combina título y categoría.

**Categoría**: nombre y slug. El slug sigue al nombre e identifica a la categoría: no hay dos
nombres que difieran sólo en mayúsculas o tildes. Iniciales: Lajas, Vírgenes, Guardianes, Cruces, Fanales,
Nacimientos, Corazones, Cuadros, Jardín y Trabajos a pedido (murales y piezas para un lugar).

## Carga inicial

- Se parte de las ~160 fotos del Drive de Ceci. Se descartan duplicadas, borrosas y las que no
  muestran una obra; quedan de 1 a 4 fotos por obra.
- Título, medidas y descripción salen de los nombres de archivo y de sus publicaciones de
  Instagram. Lo que no está ahí se deja vacío. Los títulos faltantes son descriptivos
  ("Elefante", "Cruz azul").
- Cada ficha puede llevar precio y estado. Sin precio se muestra "Consultar precio", y sin estado
  la obra arranca como "Por encargo". Ceci ajusta lo que corresponda en el panel.
- La obra inspirada en "Mujer con dos palomas" de Cándido Bidó lo aclara en su descripción.
- Las fotos donde aparecen otras personas no se publican. De Ceci se usan la del mural de flores
  y la de la paloma.
- La selección y la categoría de cada foto se hacen mirándola, como parte del trabajo, y quedan en
  una planilla visual local para que Julián la revise antes de cargar.
- La categoría sigue el nombre que le puso Ceci; si no tiene, el motivo o el soporte de la pieza.
  Los cuadros sin otra categoría van a Cuadros, y los murales y piezas para un lugar, a Trabajos
  a pedido.
- La ficha de cada obra inicial vive en un archivo del repo; las fotos originales, sólo en local.
- La carga agrega únicamente las obras cuyo slug no se cargó nunca. No modifica las existentes ni
  repone las que Ceci haya eliminado.

## Identidad visual

- **Tesis:** la pizarra de sus lajas como soporte, y el color puesto como teselas.
- **Color:** pizarra `#2b3336` de fondo, blanco azulado `#eef2f2` para texto, cobalto `#1b4db3` y
  turquesa `#2a9fb0` en campos que ocupan todo el ancho, ámbar `#f3a53c` para la acción
  principal, celeste `#8fd6e0` para estados y enlaces. Terracota `#e0623a` y petróleo `#0d6f78`
  aparecen sólo en la guarda.
- **Tipografía:** Grenze para títulos y Rosario para textos, servidas desde el propio sitio.
- **Firma:** guarda de teselas irregulares entre secciones, y el logo del corazón en SVG.
- **Fotos:** en su proporción original, en columnas. Sin filtros ni marcos.
- **Movimiento:** las teselas de la primera guarda se acomodan una vez al cargar. Se omite si la
  persona prefiere menos movimiento.
- En el celular la paloma va arriba y el texto debajo, sin superponerse.
- Logo: `docs/identidad/corazon.svg`. Referencia visual: boceto local
  `.superpowers/bocetos/laja-color.html`, paleta A.

## Cómo se construye

- **Base:** Next.js (App Router) y TypeScript en Vercel Hobby. Repo público
  `julipetric/cs-mosaico`, conectado a Vercel para publicar al subir a `main`.
- **Datos:** Postgres de Neon, instalado desde Vercel Marketplace.
- **Fotos:** Vercel Blob público. El navegador achica cada foto antes de subirla, y el servidor la
  valida, le quita los metadatos y genera tres tamaños WebP (480, 960 y 1800 px). Las páginas
  usan esos tamaños directamente y no consumen la cuota de optimización de imágenes.
- **Velocidad:** las páginas públicas se guardan en caché y se renuevan cuando el panel guarda.
- **Analytics:** Vercel Web Analytics mide visitas por página. El panel queda excluido.
- **Buscadores:** títulos y descripciones por página, mapa del sitio e imagen para compartir.
- **Datos separados:** producción tiene su base y su almacén de fotos. Desarrollo y las versiones
  previas de Vercel comparten otra base y otro almacén, con datos de prueba.
- **Límites:** hasta 10 fotos por obra. El navegador las reduce a 2000 px de lado mayor antes de
  subirlas, y el servidor rechaza archivos de más de 4 MB.

### Seguridad

- La clave se guarda sólo como hash, en una variable de entorno. La elige Julián con Ceci y la
  carga Julián con un comando del proyecto. Si Ceci la olvida, Julián repite ese comando y vuelve
  a publicar. Cambiar la clave cierra las sesiones abiertas.
- La sesión es una cookie firmada, inaccesible para JavaScript y sólo por HTTPS.
- Cada acción del panel y cada subida verifican la sesión en el servidor.
- Tras 5 intentos fallidos en 15 minutos desde una misma conexión, el ingreso se pausa 15 minutos.
  Los intentos se registran en la base de datos.
- Ninguna credencial entra al repositorio.

## Calidad

- Pruebas automáticas de las reglas: precio y etiquetas por estado, descuento de stock, mensaje
  de WhatsApp, slugs, sesión, límite de intentos y carga repetible.
- Recorrido completo en navegador, en tamaño celular y escritorio: ver, filtrar, consultar,
  ingresar, crear, editar, vender, ocultar y eliminar.
- Contraste AA, uso completo con teclado y texto alternativo en todas las fotos.
- Revisión final independiente de diseño, código y seguridad.

## Publicación

1. Publicación en una dirección de Vercel con los datos definitivos, oculta para buscadores. La
   revisan Julián y Ceci, y lo que Ceci edite ahí se conserva.
2. Ceci aprueba los textos y su foto, y confirma que su número quede visible.
3. Se habilita para buscadores. La dirección es `csmosaico.vercel.app` si está libre; el dominio
   propio se conecta después.

Necesita a Julián: aceptar los términos de Neon en Vercel, elegir la clave y pasar el número.

## Queda a criterio de quien construye

Estructura de carpetas, librerías menores, diseño fino del panel, detalle de animaciones y
textos de ayuda, dentro de la identidad y la voz definidas.
