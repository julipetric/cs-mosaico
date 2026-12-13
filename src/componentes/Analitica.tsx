'use client'

import { Analytics } from '@vercel/analytics/next'
import { descartarPanel } from '@/analitica'

/** Medición de visitas del sitio público; el panel no se mide. */
export function Analitica() {
  return <Analytics beforeSend={descartarPanel} />
}
