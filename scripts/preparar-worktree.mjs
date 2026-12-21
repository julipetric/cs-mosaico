// Deja un worktree nuevo listo para trabajar: copia `.env.local` del checkout principal y
// instala las dependencias. Orca lo ejecuta como script de setup (ver `orca.yaml`) con
// ORCA_ROOT_PATH apuntando al checkout principal.
//
// La base local (`.datos-locales/`) y las fotos (`public/_local/`) no se copian: cada worktree
// arranca con las suyas vacías y se llenan con `npm run cargar`.
import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const raiz = process.env.ORCA_ROOT_PATH
const destino = join(process.cwd(), '.env.local')

if (raiz && !existsSync(destino)) {
  const origen = join(raiz, '.env.local')
  if (existsSync(origen)) {
    copyFileSync(origen, destino)
    console.log('Copiado .env.local desde el checkout principal')
  }
}

const npm = spawnSync('npm', ['ci'], { stdio: 'inherit', shell: true })
process.exit(npm.status ?? 1)
