import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const categorias = pgTable('categorias', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull(),
  // La identidad de una categoría es su slug: dos nombres que difieren sólo en mayúsculas
  // o tildes son la misma categoría.
  slug: text('slug').notNull().unique(),
  // Posición de alta; define el orden en que se listan las categorías.
  orden: integer('orden').notNull().generatedAlwaysAsIdentity(),
  descripcion: text('descripcion'),
  // Valores que heredan las obras de la categoría que no definen los propios.
  medidas: text('medidas'),
  tiempoEncargo: text('tiempo_encargo'),
})

export const obras = pgTable(
  'obras',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    titulo: text('titulo').notNull(),
    categoriaId: uuid('categoria_id')
      .notNull()
      .references(() => categorias.id),
    descripcion: text('descripcion'),
    medidas: text('medidas'),
    tiempoEncargo: text('tiempo_encargo'),
    // Sin definir es `null`: no se sabe dónde puede ir la pieza.
    ambiente: text('ambiente', { enum: ['exterior', 'interior', 'ambos'] }),
    precio: integer('precio'),
    estado: text('estado', { enum: ['disponible', 'por_encargo', 'vendida'] }).notNull(),
    stock: integer('stock'),
    destacada: boolean('destacada').notNull().default(false),
    visible: boolean('visible').notNull().default(true),
    creadaEn: timestamp('creada_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('obras_categoria_idx').on(t.categoriaId)],
)

export const fotos = pgTable(
  'fotos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Una foto subida queda sin obra hasta que se guarda el formulario que la incluye.
    obraId: uuid('obra_id').references(() => obras.id, { onDelete: 'cascade' }),
    orden: integer('orden').notNull().default(0),
    ancho: integer('ancho').notNull(),
    alto: integer('alto').notNull(),
    url480: text('url480').notNull(),
    url960: text('url960').notNull(),
    url1800: text('url1800').notNull(),
    alt: text('alt'),
    creadaEn: timestamp('creada_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('fotos_obra_idx').on(t.obraId)],
)

export const ingresosFallidos = pgTable('ingresos_fallidos', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  origen: text('origen').notNull(),
  en: timestamp('en', { withTimezone: true }).notNull().defaultNow(),
})

export const cargas = pgTable('cargas', {
  slug: text('slug').primaryKey(),
  cargadaEn: timestamp('cargada_en', { withTimezone: true }).notNull().defaultNow(),
})
