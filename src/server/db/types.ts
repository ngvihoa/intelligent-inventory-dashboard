import type { ColumnType, Generated } from 'kysely'

type Timestamp = ColumnType<Date, Date | string | undefined, Date | string>

export interface DealerGroupsTable {
  id: string
  name: string
  created_at: Generated<Timestamp>
}

export interface DealershipsTable {
  id: string
  dealer_group_id: string
  name: string
  code: string
  created_at: Generated<Timestamp>
}

export interface ManagersTable {
  id: string
  email: string
  display_name: string
  created_at: Generated<Timestamp>
}

export interface DealershipMembershipsTable {
  manager_id: string
  dealership_id: string
  created_at: Generated<Timestamp>
}

export interface VehiclesTable {
  id: string
  dealership_id: string
  stock_number: string
  make: string
  model: string
  model_year: number
  price_cents: number
  acquired_on: ColumnType<string, string, string>
  photo_urls: ColumnType<string[], string[], string[]>
  created_at: Generated<Timestamp>
}

export interface Database {
  dealer_groups: DealerGroupsTable
  dealerships: DealershipsTable
  managers: ManagersTable
  dealership_memberships: DealershipMembershipsTable
  vehicles: VehiclesTable
}
