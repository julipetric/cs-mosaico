import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const metadata: Metadata = { title: 'No encontré esa página' }

/**
 * Toda dirección que ninguna página del sitio resuelve termina acá, para que la página de
 * "no encontré" se vea dentro del marco del sitio y responda 404.
 */
export default function NoEncontrada() {
  notFound()
}
