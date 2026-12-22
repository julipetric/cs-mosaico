# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js en Vercel (plan Hobby) con Vercel Analytics; fotos y datos del catálogo
también en Vercel. Permite que Ceci publique cambios desde su celular sin redesplegar el sitio
y sin sumar la cuenta de un gestor de contenidos externo.

## Users

- **Visitantes:** personas que llegan a ver las obras de Ceci Schaller, en buena parte desde
  Instagram y desde el celular. Quieren ver qué hace, si una pieza está disponible y cómo
  pedirla, o proponerle un trabajo a medida.
- **Ceci:** artista de mosaico y única administradora. Carga obras, cambia precios, stock y
  estado desde el celular. No es usuaria técnica.

## Product Purpose

Catálogo de obras en mosaico. Muestra trabajos hechos y disponibles, con o sin precio, y lleva
cada interés a una conversación de WhatsApp con Ceci. Funciona si quien visita encuentra una
obra y le escribe, y si Ceci mantiene el catálogo al día sin ayuda.

## Positioning

Piezas únicas hechas a mano por Ceci, tanto de catálogo como a pedido. Quien consulta habla
directamente con la artista.

## Operating Context

- El contacto actual es por mensaje directo en Instagram (@cecischaller.mosaico).
- Las obras se fotografían con el celular, muchas al aire libre, con encuadres y luces dispares.
- Las categorías del catálogo son: Guardianes, Símbolos de fe, Lajas, Tutores, Vírgenes y
  Cuadros y murales. Ceci además toma encargos a medida.

## Capabilities and Constraints

- Catálogo con filtros por categoría y por ambiente (exterior o interior) y una ficha por obra.
- Cada categoría puede tener descripción, medidas y tiempo de encargo.
- Cada obra tiene fotos, categoría, descripción, medidas, tiempo de encargo, ambiente, precio
  opcional, stock y estado: disponible, por encargo o vendida. Sin medidas o tiempo propios, usa
  los de su categoría.
- Sin precio cargado, la ficha dice "Precio a consultar" y el mensaje lo pregunta. La grilla muestra
  el precio si está cargado y el estado sólo en las obras disponibles o vendidas.
- El filtro de ambiente aparece cuando al menos la mitad de las obras tiene ese dato, y dice cuántas obras quedan afuera por no tener ese dato. El ambiente elegido se conserva al cambiar de categoría; una categoría sin obras para él las muestra todas y lo aclara.
- Las obras vendidas siguen visibles, marcadas como vendidas y con una consulta por algo parecido.
- Cada consulta abre WhatsApp con un mensaje ya escrito que nombra la obra.
- Panel privado con una única clave de acceso, usable desde el celular.
- Sin carrito, pagos ni cuentas de visitantes.
- La página no menciona ubicación ni envíos.
- Las fotos se publican sin metadatos de ubicación.
- El repositorio es público: claves y credenciales viven sólo en variables de entorno.
- Sin definir: número de WhatsApp, precios, medidas y disponibilidad de la mayoría de las obras.
- Los talleres que Ceci dicta quedan fuera del alcance.

## Brand Commitments

- Proyecto `cs-mosaico`; nombre de la página: csmosaico. Dominio propio sin definir.
- Firma como Ceci Schaller. Su logo es un corazón de teselas azules con borde blanco.
- La identidad parte de la que ya usa en Instagram: azules, turquesas y gris pizarra,
  a los que se suman los colores vivos de las obras sobre un fondo claro.
- Frase propia: "Piezas que capturan la esencia de tus emociones y la transforman en una obra
  atemporal".
- Voz cercana, en español rioplatense y en primera persona.

## Evidence on Hand

- Unas 160 fotos compartidas por Ceci, con repetidas, de unas 70 obras distintas (estimación).
- Fotos de Ceci: junto al mural de flores rosas y junto al mosaico circular de la paloma.
- Nombres, materiales y medidas de algunas obras en sus publicaciones de Instagram.
- No hay testimonios, precios ni datos de ventas: no se inventan.

## Product Principles

1. La obra manda: la interfaz acompaña y no compite con las fotos.
2. Toda página termina en una conversación con Ceci.
3. Si un dato no está confirmado, se invita a consultar.
4. Lo que Ceci hace seguido tiene que resolverse en pocos toques desde el celular.

## Accessibility & Inclusion

Contraste y tamaños de texto legibles, navegación por teclado y texto alternativo en cada obra.
