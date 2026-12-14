import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool, type PoolConfig } from 'pg'

export type Database = ReturnType<typeof drizzle>

export interface Connection {
  db: Database
  close: () => Promise<void>
}

export function connect(connectionString: string, pool: Pick<PoolConfig, 'max'> = {}): Connection {
  const instance = new Pool({ connectionString, ...pool })
  return {
    db: drizzle(instance, { casing: 'snake_case' }),
    close: () => instance.end(),
  }
}
