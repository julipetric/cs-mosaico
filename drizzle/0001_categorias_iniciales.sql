INSERT INTO "categorias" ("nombre", "slug") VALUES
  ('Lajas', 'lajas'),
  ('Vírgenes', 'virgenes'),
  ('Guardianes', 'guardianes'),
  ('Cruces', 'cruces'),
  ('Fanales', 'fanales'),
  ('Nacimientos', 'nacimientos'),
  ('Corazones', 'corazones'),
  ('Cuadros', 'cuadros'),
  ('Jardín', 'jardin'),
  ('Trabajos a pedido', 'trabajos-a-pedido')
ON CONFLICT ("slug") DO NOTHING;
