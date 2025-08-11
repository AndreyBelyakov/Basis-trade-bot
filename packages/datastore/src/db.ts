import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export function createDatabase(connectionString: string) {
  const client = postgres(connectionString);
  return drizzle(client);
}

export type Database = ReturnType<typeof createDatabase>;
