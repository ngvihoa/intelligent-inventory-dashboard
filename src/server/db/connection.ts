import { Kysely, PostgresDialect } from 'kysely'
import { Pool } from 'pg'

import type { Database } from './types'

let database: Kysely<Database> | undefined

export function getDatabase(): Kysely<Database> {
  if (!database) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      throw new Error('DATABASE_URL is required')
    }

    database = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString, max: 10 }),
      }),
    })
  }

  return database
}
