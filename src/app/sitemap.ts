import type { MetadataRoute } from 'next'
import { obrasVisibles } from '@/db/publico'
import { indexando } from '@/indexacion'
import { entradasMapa } from '@/seo'
import { urlSitio } from '@/sitio'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const indexar = indexando()
  const obras = indexar ? await obrasVisibles() : []
  return entradasMapa(obras, urlSitio(), indexar)
}
