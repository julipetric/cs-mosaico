import type { MetadataRoute } from 'next'
import { reglasRobots } from '@/indexacion'
import { urlSitio } from '@/sitio'

export default function robots(): MetadataRoute.Robots {
  return reglasRobots(process.env, urlSitio())
}
