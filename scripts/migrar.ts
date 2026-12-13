// Aplica las migraciones de `drizzle/` a la base de DATABASE_URL.
import { Pool, neonConfig } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { migrate } from 'drizzle-orm/neon-serverless/migrator'
import ws from 'ws'
import { registrarErroresDelPool } from '../src/db/pool.ts'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta la variable de entorno DATABASE_URL.')
  process.exit(1)
}

neonConfig.webSocketConstructor = ws
const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 10_000 })
registrarErroresDelPool(pool)
await migrate(drizzle(pool), { migrationsFolder: 'drizzle' })
await pool.end()
console.log('Migraciones aplicadas.')
