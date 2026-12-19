import 'dotenv/config'

import { getDatabase } from '../src/server/db/connection'

const database = getDatabase()

const groupId = '10000000-0000-4000-8000-000000000001'
const dealershipNorth = '20000000-0000-4000-8000-000000000001'
const dealershipCentral = '20000000-0000-4000-8000-000000000002'
const managerPrimary = '30000000-0000-4000-8000-000000000001'
const managerShared = '30000000-0000-4000-8000-000000000002'

try {
  await database
    .insertInto('dealer_groups')
    .values({ id: groupId, name: 'Demo Motor Group' })
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute()

  await database
    .insertInto('dealerships')
    .values([
      {
        id: dealershipNorth,
        dealer_group_id: groupId,
        name: 'North Motors',
        code: 'NORTH',
      },
      {
        id: dealershipCentral,
        dealer_group_id: groupId,
        name: 'Central Motors',
        code: 'CENTRAL',
      },
    ])
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute()

  await database
    .insertInto('managers')
    .values([
      {
        id: managerPrimary,
        email: 'manager@example.com',
        display_name: 'Alex Manager',
      },
      {
        id: managerShared,
        email: 'regional@example.com',
        display_name: 'Sam Regional',
      },
    ])
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute()

  await database
    .insertInto('dealership_memberships')
    .values([
      { manager_id: managerPrimary, dealership_id: dealershipNorth },
      { manager_id: managerShared, dealership_id: dealershipNorth },
      { manager_id: managerShared, dealership_id: dealershipCentral },
    ])
    .onConflict((conflict) =>
      conflict.columns(['manager_id', 'dealership_id']).doNothing(),
    )
    .execute()

  await database
    .insertInto('vehicles')
    .values([
      {
        id: '40000000-0000-4000-8000-000000000001',
        dealership_id: dealershipNorth,
        stock_number: 'N-1001',
        make: 'Toyota',
        model: 'Corolla',
        model_year: 2022,
        price_cents: 1899000,
        acquired_on: '2026-03-10',
        photo_urls: ['https://example.com/vehicles/N-1001/front.jpg'],
      },
      {
        id: '40000000-0000-4000-8000-000000000002',
        dealership_id: dealershipNorth,
        stock_number: 'N-1002',
        make: 'Honda',
        model: 'Civic',
        model_year: 2021,
        price_cents: 2145000,
        acquired_on: '2026-01-15',
        photo_urls: [],
      },
      {
        id: '40000000-0000-4000-8000-000000000003',
        dealership_id: dealershipCentral,
        stock_number: 'C-2001',
        make: 'Mazda',
        model: 'CX-5',
        model_year: 2023,
        price_cents: 2630000,
        acquired_on: '2026-06-20',
        photo_urls: ['https://example.com/vehicles/C-2001/front.jpg'],
      },
    ])
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute()

  console.info('Deterministic demo seed applied')
} catch (error) {
  console.error('Database seed failed')
  process.exitCode = 1
} finally {
  await database.destroy()
}
