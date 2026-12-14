-- Las categorías se identifican por slug. Una que ya exista con uno de estos slugs se conserva
-- con sus obras y recibe el nombre y los valores de abajo.
INSERT INTO "categorias" ("nombre", "slug") VALUES
  ('Guardianes', 'guardianes'),
  ('Símbolos de fe', 'simbolos-de-fe'),
  ('Lajas', 'lajas'),
  ('Tutores', 'tutores'),
  ('Vírgenes', 'virgenes'),
  ('Cuadros y murales', 'cuadros-y-murales')
ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
UPDATE "categorias" AS c SET
  "nombre" = v."nombre",
  "descripcion" = v."descripcion",
  "medidas" = v."medidas",
  "tiempo_encargo" = v."tiempo_encargo"
FROM (VALUES
  ('guardianes', 'Guardianes', 'Cuneros para nacimiento o bautismo.', '12 × 15 cm', '3 días'),
  ('simbolos-de-fe', 'Símbolos de fe', NULL, NULL, '3 días'),
  ('lajas', 'Lajas', NULL, NULL, '5 días'),
  ('tutores', 'Tutores', NULL, NULL, '3 días'),
  ('virgenes', 'Vírgenes', NULL, NULL, 'desde 10 días'),
  ('cuadros-y-murales', 'Cuadros y murales', NULL, NULL, NULL)
) AS v("slug", "nombre", "descripcion", "medidas", "tiempo_encargo")
WHERE c."slug" = v."slug";--> statement-breakpoint
-- Obras cuyo destino difiere del de su categoría. Cada una se mueve sólo si está en la categoría
-- de la carga inicial: en cualquier otra, su ubicación es una decisión tomada desde el panel.
UPDATE "obras" AS o SET "categoria_id" = destino."id"
FROM (VALUES
  ('espiritu-santo-con-marco-marron', 'cuadros', 'simbolos-de-fe'),
  ('espiritu-santo-con-marco-blanco', 'cuadros', 'simbolos-de-fe'),
  ('placa-colegio-del-huerto', 'trabajos-a-pedido', 'virgenes'),
  ('portamangueras', 'jardin', 'cuadros-y-murales')
) AS m("obra", "desde", "hacia"), "categorias" AS origen, "categorias" AS destino
WHERE o."slug" = m."obra"
  AND origen."slug" = m."desde"
  AND destino."slug" = m."hacia"
  AND o."categoria_id" = origen."id";--> statement-breakpoint
UPDATE "obras" SET "visible" = false WHERE "slug" = 'dos-fanales';--> statement-breakpoint
UPDATE "obras" AS o SET "categoria_id" = destino."id"
FROM (VALUES
  ('cruces', 'simbolos-de-fe'),
  ('nacimientos', 'simbolos-de-fe'),
  ('jardin', 'tutores'),
  ('cuadros', 'cuadros-y-murales'),
  ('corazones', 'cuadros-y-murales'),
  ('trabajos-a-pedido', 'cuadros-y-murales'),
  ('fanales', 'cuadros-y-murales')
) AS m("desde", "hacia"), "categorias" AS origen, "categorias" AS destino
WHERE origen."slug" = m."desde"
  AND destino."slug" = m."hacia"
  AND o."categoria_id" = origen."id";--> statement-breakpoint
DELETE FROM "categorias" WHERE "slug" IN
  ('cruces', 'jardin', 'cuadros', 'nacimientos', 'corazones', 'trabajos-a-pedido', 'fanales');--> statement-breakpoint
-- El orden de listado es el de alta: cada renovación de la identidad manda la fila al final.
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'guardianes';--> statement-breakpoint
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'simbolos-de-fe';--> statement-breakpoint
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'lajas';--> statement-breakpoint
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'tutores';--> statement-breakpoint
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'virgenes';--> statement-breakpoint
UPDATE "categorias" SET "orden" = DEFAULT WHERE "slug" = 'cuadros-y-murales';--> statement-breakpoint
-- El ambiente se define sólo en las obras cuya descripción lo dice.
UPDATE "obras" SET "ambiente" = 'exterior' WHERE "slug" IN (
  'koi-turquesa',
  'koi-naranja',
  'koi-blanco-y-negro',
  'nuestra-senora-del-carmen',
  'faro-de-esperanza',
  'paternar',
  'libelulas',
  'lilium'
);--> statement-breakpoint
UPDATE "obras" SET "ambiente" = 'ambos' WHERE "slug" IN ('hada-rosada', 'hada-celeste');
