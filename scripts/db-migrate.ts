import 'dotenv/config'

import { FileMigrationProvider, Migrator } from 'kysely/migration'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { getDatabase } from '../src/server/db/connection'

const database = getDatabase()
const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/server/db/migrations',
)
const migrator = new Migrator({
  db: database,
  provider: new FileMigrationProvider({
    fs,
    path,
    migrationFolder: migrationsFolder,
  }),
})

try {
  const { error, results } = await migrator.migrateToLatest()
  for (const result of results ?? []) {
    console.info(`${result.status}: ${result.migrationName}`)
  }
  if (error) throw error
} catch (error) {
  console.error('Database migrations failed')
  process.exitCode = 1
} finally {
  await database.destroy()
}
