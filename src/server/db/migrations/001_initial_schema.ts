import type { Kysely } from 'kysely'
import { sql } from 'kysely'

import type { Database } from '../types'

export async function up(db: Kysely<Database>): Promise<void> {
  await db.schema
    .createTable('dealer_groups')
    .addColumn('id', 'uuid', (column) => column.primaryKey())
    .addColumn('name', 'varchar(160)', (column) => column.notNull())
    .addColumn('created_at', 'timestamptz', (column) =>
      column.notNull().defaultTo(db.fn('now', [])),
    )
    .execute()

  await db.schema
    .createTable('dealerships')
    .addColumn('id', 'uuid', (column) => column.primaryKey())
    .addColumn('dealer_group_id', 'uuid', (column) =>
      column.notNull().references('dealer_groups.id').onDelete('cascade'),
    )
    .addColumn('name', 'varchar(160)', (column) => column.notNull())
    .addColumn('code', 'varchar(40)', (column) => column.notNull().unique())
    .addColumn('created_at', 'timestamptz', (column) =>
      column.notNull().defaultTo(db.fn('now', [])),
    )
    .execute()

  await db.schema
    .createTable('managers')
    .addColumn('id', 'uuid', (column) => column.primaryKey())
    .addColumn('email', 'varchar(254)', (column) => column.notNull().unique())
    .addColumn('display_name', 'varchar(160)', (column) => column.notNull())
    .addColumn('created_at', 'timestamptz', (column) =>
      column.notNull().defaultTo(db.fn('now', [])),
    )
    .execute()

  await db.schema
    .createTable('dealership_memberships')
    .addColumn('manager_id', 'uuid', (column) =>
      column.notNull().references('managers.id').onDelete('cascade'),
    )
    .addColumn('dealership_id', 'uuid', (column) =>
      column.notNull().references('dealerships.id').onDelete('cascade'),
    )
    .addColumn('created_at', 'timestamptz', (column) =>
      column.notNull().defaultTo(db.fn('now', [])),
    )
    .addPrimaryKeyConstraint('dealership_memberships_pk', [
      'manager_id',
      'dealership_id',
    ])
    .execute()

  await db.schema
    .createTable('vehicles')
    .addColumn('id', 'uuid', (column) => column.primaryKey())
    .addColumn('dealership_id', 'uuid', (column) =>
      column.notNull().references('dealerships.id').onDelete('cascade'),
    )
    .addColumn('stock_number', 'varchar(40)', (column) => column.notNull())
    .addColumn('make', 'varchar(80)', (column) => column.notNull())
    .addColumn('model', 'varchar(120)', (column) => column.notNull())
    .addColumn('model_year', 'integer', (column) => column.notNull())
    .addColumn('price_cents', 'integer', (column) => column.notNull())
    .addColumn('acquired_on', 'date', (column) => column.notNull())
    .addColumn('photo_urls', 'jsonb', (column) =>
      column.notNull().defaultTo(sql`'[]'::jsonb`),
    )
    .addColumn('created_at', 'timestamptz', (column) =>
      column.notNull().defaultTo(db.fn('now', [])),
    )
    .addUniqueConstraint('vehicles_dealership_stock_number_unique', [
      'dealership_id',
      'stock_number',
    ])
    .execute()
}

export async function down(db: Kysely<Database>): Promise<void> {
  await db.schema.dropTable('vehicles').execute()
  await db.schema.dropTable('dealership_memberships').execute()
  await db.schema.dropTable('managers').execute()
  await db.schema.dropTable('dealerships').execute()
  await db.schema.dropTable('dealer_groups').execute()
}
